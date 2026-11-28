package com.placementportal;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.placementportal.dto.GoogleLoginRequest;
import com.placementportal.entity.CompanyProfile;
import com.placementportal.entity.StudentProfile;
import com.placementportal.entity.User;
import com.placementportal.enums.Role;
import com.placementportal.exception.ForbiddenException;
import com.placementportal.exception.UnauthorizedException;
import com.placementportal.repository.CompanyProfileRepository;
import com.placementportal.repository.StudentProfileRepository;
import com.placementportal.repository.UserRepository;
import com.placementportal.security.AppSecurityProperties;
import com.placementportal.security.GoogleIdTokenVerifierService;
import com.placementportal.security.GoogleTokenVerifier;
import com.placementportal.security.JwtService;
import com.placementportal.service.AuthService;
import io.jsonwebtoken.Jwts;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class GoogleAuthTest {

    @Test
    void googleIdTokenVerifierValidatesRs256SignatureClaimsAndAudience() throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA");
        kpg.initialize(2048);
        KeyPair kp = kpg.generateKeyPair();
        RSAPublicKey pubKey = (RSAPublicKey) kp.getPublic();

        String clientId = "test-google-client.apps.googleusercontent.com";
        GoogleIdTokenVerifierService verifier = new GoogleIdTokenVerifierService(clientId, new ObjectMapper());

        // Inject public JWK directly into cache via package-accessible reflection-free test hook or field
        var field = GoogleIdTokenVerifierService.class.getDeclaredField("cachedKeys");
        field.setAccessible(true);
        @SuppressWarnings("unchecked")
        Map<String, RSAPublicKey> cache = (ConcurrentHashMap<String, RSAPublicKey>) field.get(verifier);
        cache.put("test-kid-1", pubKey);
        var expField = GoogleIdTokenVerifierService.class.getDeclaredField("cacheExpiresAt");
        expField.setAccessible(true);
        expField.set(verifier, Instant.now().plusSeconds(3600));

        String validJwt = Jwts.builder()
            .header().add("kid", "test-kid-1").and()
            .issuer("https://accounts.google.com")
            .audience().add(clientId).and()
            .subject("google-sub-123")
            .claim("email", "Tharun.Student@Gmail.com")
            .claim("email_verified", true)
            .claim("name", "Tharun Gutta")
            .issuedAt(Date.from(Instant.now()))
            .expiration(Date.from(Instant.now().plusSeconds(600)))
            .signWith(kp.getPrivate())
            .compact();

        GoogleTokenVerifier.GoogleUserClaims verified = verifier.verify(validJwt);
        assertThat(verified.email()).isEqualTo("tharun.student@gmail.com");
        assertThat(verified.fullName()).isEqualTo("Tharun Gutta");
        assertThat(verified.emailVerified()).isTrue();

        String wrongAudJwt = Jwts.builder()
            .header().add("kid", "test-kid-1").and()
            .issuer("https://accounts.google.com")
            .audience().add("other-app.apps.googleusercontent.com").and()
            .claim("email", "tharun@gmail.com")
            .claim("email_verified", true)
            .expiration(Date.from(Instant.now().plusSeconds(600)))
            .signWith(kp.getPrivate())
            .compact();

        assertThatThrownBy(() -> verifier.verify(wrongAudJwt))
            .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void authServiceGoogleLoginCreatesStudentAndBlocksAdminCreation() {
        UserRepository userRepo = mock(UserRepository.class);
        StudentProfileRepository studentRepo = mock(StudentProfileRepository.class);
        CompanyProfileRepository companyRepo = mock(CompanyProfileRepository.class);
        GoogleTokenVerifier verifier = mock(GoogleTokenVerifier.class);

        AppSecurityProperties props = new AppSecurityProperties();
        props.setJwtSecret("test-secret-with-at-least-sixty-four-characters-for-signing-tests-2026");
        props.setJwtExpirationSeconds(3600);
        props.setCookieName("PP_ACCESS_TOKEN");
        JwtService jwtService = new JwtService(props);

        AuthService authService = new AuthService(
            userRepo,
            studentRepo,
            companyRepo,
            new BCryptPasswordEncoder(),
            jwtService,
            props,
            verifier
        );

        when(verifier.verify("student-token"))
            .thenReturn(new GoogleTokenVerifier.GoogleUserClaims("new.student@gmail.com", "New Student", true));
        when(userRepo.findByEmailIgnoreCase("new.student@gmail.com")).thenReturn(Optional.empty());
        when(userRepo.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(studentRepo.save(any(StudentProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        MockHttpServletResponse httpRes = new MockHttpServletResponse();
        var dto = authService.loginWithGoogle(new GoogleLoginRequest("student-token", Role.STUDENT, null), httpRes);
        assertThat(dto.email()).isEqualTo("new.student@gmail.com");
        assertThat(dto.role()).isEqualTo(Role.STUDENT);
        assertThat(httpRes.getHeader("Set-Cookie")).contains("PP_ACCESS_TOKEN=");
        verify(studentRepo).save(any(StudentProfile.class));

        // Attempting ADMIN provisioning via Google is rejected
        when(verifier.verify("admin-token"))
            .thenReturn(new GoogleTokenVerifier.GoogleUserClaims("intruder@gmail.com", "Intruder", true));
        when(userRepo.findByEmailIgnoreCase("intruder@gmail.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() ->
            authService.loginWithGoogle(new GoogleLoginRequest("admin-token", Role.ADMIN, null), new MockHttpServletResponse())
        ).isInstanceOf(ForbiddenException.class);

        // New RECRUITER via Google creates CompanyProfile cleanly
        when(verifier.verify("rec-token"))
            .thenReturn(new GoogleTokenVerifier.GoogleUserClaims("hr@newcorp.com", "Alex HR", true));
        when(userRepo.findByEmailIgnoreCase("hr@newcorp.com")).thenReturn(Optional.empty());
        when(companyRepo.save(any(CompanyProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        var recDto = authService.loginWithGoogle(
            new GoogleLoginRequest("rec-token", Role.RECRUITER, "NewCorp Systems"),
            new MockHttpServletResponse()
        );
        assertThat(recDto.role()).isEqualTo(Role.RECRUITER);
        verify(companyRepo).save(any(CompanyProfile.class));
    }
}
