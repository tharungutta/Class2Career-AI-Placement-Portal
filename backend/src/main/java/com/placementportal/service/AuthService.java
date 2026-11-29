package com.placementportal.service;

import com.placementportal.dto.GoogleLoginRequest;
import com.placementportal.dto.LoginRequest;
import com.placementportal.dto.RegisterRequest;
import com.placementportal.dto.UserDto;
import com.placementportal.entity.CompanyProfile;
import com.placementportal.entity.StudentProfile;
import com.placementportal.entity.User;
import com.placementportal.enums.Role;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ConflictException;
import com.placementportal.exception.ForbiddenException;
import com.placementportal.exception.UnauthorizedException;
import com.placementportal.repository.CompanyProfileRepository;
import com.placementportal.repository.StudentProfileRepository;
import com.placementportal.repository.UserRepository;
import com.placementportal.security.AppSecurityProperties;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.security.GoogleTokenVerifier;
import com.placementportal.security.JwtService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final CompanyProfileRepository companyProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AppSecurityProperties securityProperties;
    private final GoogleTokenVerifier googleTokenVerifier;
    private final boolean requireRecruiterApproval;

    public AuthService(
        UserRepository userRepository,
        StudentProfileRepository studentProfileRepository,
        CompanyProfileRepository companyProfileRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        AppSecurityProperties securityProperties,
        GoogleTokenVerifier googleTokenVerifier
    ) {
        this(
            userRepository,
            studentProfileRepository,
            companyProfileRepository,
            passwordEncoder,
            jwtService,
            securityProperties,
            googleTokenVerifier,
            true
        );
    }

    @Autowired
    public AuthService(
        UserRepository userRepository,
        StudentProfileRepository studentProfileRepository,
        CompanyProfileRepository companyProfileRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        AppSecurityProperties securityProperties,
        GoogleTokenVerifier googleTokenVerifier,
        @Value("${app.recruiter.require-approval:true}") boolean requireRecruiterApproval
    ) {
        this.userRepository = userRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.companyProfileRepository = companyProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.securityProperties = securityProperties;
        this.googleTokenVerifier = googleTokenVerifier;
        this.requireRecruiterApproval = requireRecruiterApproval;
    }

    @Transactional
    public UserDto register(RegisterRequest request, HttpServletResponse response) {
        if (request.role() == Role.ADMIN) {
            throw new ForbiddenException("Admin accounts can only be provisioned via backend configuration");
        }
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }
        if (request.role() == Role.RECRUITER && (request.companyName() == null || request.companyName().isBlank())) {
            throw new BadRequestException("Company name is required for recruiter registration");
        }

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setFullName(request.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user = userRepository.save(user);

        if (request.role() == Role.STUDENT) {
            StudentProfile profile = new StudentProfile();
            profile.setUser(user);
            profile.setDepartment(request.department() != null ? request.department().trim() : null);
            profile.setGraduationYear(request.graduationYear());
            profile.setCgpa(request.cgpa());
            studentProfileRepository.save(profile);
        } else if (request.role() == Role.RECRUITER) {
            CompanyProfile company = new CompanyProfile();
            company.setRecruiter(user);
            company.setCompanyName(request.companyName().trim());
            company.setContactEmail(normalizedEmail);
            company.setVerified(!requireRecruiterApproval);
            companyProfileRepository.save(company);
        }

        writeAuthCookie(response, jwtService.generateToken(user), securityProperties.getJwtExpirationSeconds());
        return toDto(user);
    }

    @Transactional(readOnly = true)
    public UserDto login(LoginRequest request, HttpServletResponse response) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        writeAuthCookie(response, jwtService.generateToken(user), securityProperties.getJwtExpirationSeconds());
        return toDto(user);
    }

    @Transactional
    public UserDto loginWithGoogle(GoogleLoginRequest request, HttpServletResponse response) {
        GoogleTokenVerifier.GoogleUserClaims googleUser = googleTokenVerifier.verify(request.credential());
        String normalizedEmail = googleUser.email().trim().toLowerCase();

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);
        if (user == null) {
            Role targetRole = request.role() != null ? request.role() : Role.STUDENT;
            if (targetRole == Role.ADMIN) {
                throw new ForbiddenException("Admin accounts cannot be created via Google Sign-In. Sign in with a provisioned officer email.");
            }
            User created = new User();
            created.setEmail(normalizedEmail);
            created.setFullName(googleUser.fullName());
            created.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
            created.setRole(targetRole);
            user = userRepository.save(created);

            if (targetRole == Role.STUDENT) {
                StudentProfile profile = new StudentProfile();
                profile.setUser(user);
                studentProfileRepository.save(profile);
            } else if (targetRole == Role.RECRUITER) {
                CompanyProfile company = new CompanyProfile();
                company.setRecruiter(user);
                String safeCompany = (request.companyName() != null && !request.companyName().isBlank())
                    ? request.companyName().trim()
                    : googleUser.fullName() + " Hiring";
                company.setCompanyName(safeCompany);
                company.setContactEmail(normalizedEmail);
                company.setVerified(!requireRecruiterApproval);
                companyProfileRepository.save(company);
            }
        }

        writeAuthCookie(response, jwtService.generateToken(user), securityProperties.getJwtExpirationSeconds());
        return toDto(user);
    }

    public void logout(HttpServletResponse response) {
        writeAuthCookie(response, "", 0);
    }

    public UserDto toDto(AuthenticatedUser principal) {
        return new UserDto(principal.getId(), principal.getEmail(), principal.getFullName(), principal.getRole());
    }

    public static UserDto toDto(User user) {
        return new UserDto(user.getId(), user.getEmail(), user.getFullName(), user.getRole());
    }

    private void writeAuthCookie(HttpServletResponse response, String token, long maxAgeSeconds) {
        ResponseCookie cookie = jwtService.buildAuthCookie(token, maxAgeSeconds);
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
