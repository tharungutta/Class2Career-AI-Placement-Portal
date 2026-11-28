package com.placementportal.config;

import com.placementportal.entity.*;
import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.PostingType;
import com.placementportal.enums.Role;
import com.placementportal.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
@Profile("demo")
public class DemoDataInitializer implements CommandLineRunner {

    private final DemoDataProperties demoProps;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final CompanyProfileRepository companyProfileRepository;
    private final SkillRepository skillRepository;
    private final JobPostingRepository jobPostingRepository;
    private final PostingSkillRepository postingSkillRepository;
    private final PlacementDriveRepository placementDriveRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataInitializer(
        DemoDataProperties demoProps,
        UserRepository userRepository,
        StudentProfileRepository studentProfileRepository,
        StudentSkillRepository studentSkillRepository,
        CompanyProfileRepository companyProfileRepository,
        SkillRepository skillRepository,
        JobPostingRepository jobPostingRepository,
        PostingSkillRepository postingSkillRepository,
        PlacementDriveRepository placementDriveRepository,
        PasswordEncoder passwordEncoder
    ) {
        this.demoProps = demoProps;
        this.userRepository = userRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.companyProfileRepository = companyProfileRepository;
        this.skillRepository = skillRepository;
        this.jobPostingRepository = jobPostingRepository;
        this.postingSkillRepository = postingSkillRepository;
        this.placementDriveRepository = placementDriveRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!demoProps.isEnabled()) {
            return;
        }
        if (userRepository.count() > 0) {
            return;
        }

        Map<String, Skill> skills = skillRepository.findAll().stream()
            .collect(Collectors.toMap(s -> s.getName().toLowerCase(), s -> s));

        User student = createUser(demoProps.getStudentEmail(), demoProps.getStudentPassword(), "Aarav Kulkarni", Role.STUDENT);
        StudentProfile studentProfile = new StudentProfile();
        studentProfile.setUser(student);
        studentProfile.setDepartment("Computer Science");
        studentProfile.setGraduationYear(2026);
        studentProfile.setCgpa(new BigDecimal("8.45"));
        studentProfile.setBio("Final-year Computer Science undergraduate focusing on backend APIs and relational databases.");
        studentProfile = studentProfileRepository.save(studentProfile);

        addStudentSkills(studentProfile, skills, List.of("Java", "MySQL"));

        User recruiter1 = createUser(demoProps.getRecruiterEmail(), demoProps.getRecruiterPassword(), "Priya Nair", Role.RECRUITER);
        CompanyProfile northstar = new CompanyProfile();
        northstar.setRecruiter(recruiter1);
        northstar.setCompanyName("Northstar Systems");
        northstar.setIndustry("Enterprise Cloud Software");
        northstar.setLocation("Bengaluru");
        northstar.setWebsite("https://northstarsystems.example.com");
        northstar.setDescription("Builds high-throughput payment settlement and campus developer infrastructure.");
        northstar.setContactEmail(demoProps.getRecruiterEmail());
        northstar = companyProfileRepository.save(northstar);

        User recruiter2 = createUser(demoProps.getSecondRecruiterEmail(), demoProps.getSecondRecruiterPassword(), "Vikram Desai", Role.RECRUITER);
        CompanyProfile kestrel = new CompanyProfile();
        kestrel.setRecruiter(recruiter2);
        kestrel.setCompanyName("Kestrel FinTech");
        kestrel.setIndustry("Financial Infrastructure");
        kestrel.setLocation("Pune");
        kestrel.setWebsite("https://kestrellabs.example.com");
        kestrel.setDescription("Provides ledger reconciliation APIs and merchant analytics for regional banks.");
        kestrel.setContactEmail(demoProps.getSecondRecruiterEmail());
        kestrel = companyProfileRepository.save(kestrel);

        createUser(demoProps.getAdminEmail(), demoProps.getAdminPassword(), "Dr. Meera Iyer", Role.ADMIN);

        JobPosting backendRole = createPosting(
            recruiter1,
            northstar,
            "Associate Platform Engineer",
            PostingType.JOB,
            "Bengaluru",
            "12.5 LPA",
            "Join the core settlement services team building resilient Spring Boot microservices, schema migrations, and automated integration suites.",
            new BigDecimal("7.50"),
            "Computer Science, Information Technology",
            2026,
            skills,
            List.of("Java", "Spring Boot", "MySQL", "Docker", "REST APIs")
        );

        createPosting(
            recruiter2,
            kestrel,
            "Frontend Engineering Intern",
            PostingType.INTERNSHIP,
            "Pune (Hybrid)",
            "35,000 / month",
            "Collaborate with product designers to build accessible merchant dashboards in React, TypeScript, and Tailwind CSS.",
            new BigDecimal("7.00"),
            "Computer Science, Information Technology, Electronics",
            2026,
            skills,
            List.of("React", "TypeScript", "Tailwind CSS", "Git")
        );

        createPosting(
            recruiter2,
            kestrel,
            "Data Engineering Intern",
            PostingType.INTERNSHIP,
            "Remote",
            "32,000 / month",
            "Optimize SQL reporting pipelines and build Python ETL validation jobs over transactional datasets.",
            new BigDecimal("7.00"),
            "Computer Science, Data Science",
            2026,
            skills,
            List.of("Python", "MySQL", "SQL Optimization", "Git")
        );

        createPosting(
            recruiter1,
            northstar,
            "Cloud & DevOps Engineer",
            PostingType.JOB,
            "Hyderabad (Hybrid)",
            "14.0 LPA",
            "Automate Kubernetes container orchestration, multi-stage Docker builds, Linux server hardening, and GitHub Actions CI/CD delivery pipelines for high-availability settlement APIs.",
            new BigDecimal("7.00"),
            "Computer Science, Information Technology, Electronics, ECE",
            2026,
            skills,
            List.of("Docker", "Kubernetes", "Linux", "CI/CD", "Git")
        );

        createPosting(
            recruiter2,
            kestrel,
            "Backend API & Microservices Intern",
            PostingType.INTERNSHIP,
            "Bengaluru (Hybrid)",
            "40,000 / month",
            "Build low-latency Spring Boot REST APIs, JPA/Hibernate persistence services, JUnit 5 integration test suites, and optimized MySQL reporting queries.",
            new BigDecimal("7.00"),
            "Computer Science, Information Technology, Electronics, ECE",
            2026,
            skills,
            List.of("Java", "Spring Boot", "Hibernate & JPA", "REST APIs", "JUnit 5", "MySQL")
        );

        createPosting(
            recruiter2,
            kestrel,
            "Full-Stack Product Engineer (Early Cohort)",
            PostingType.JOB,
            "Pune (Hybrid)",
            "13.5 LPA",
            "Build customer-facing fintech workflows with React and TypeScript backed by Spring Boot APIs and MySQL.",
            new BigDecimal("7.50"),
            "Computer Science, Information Technology, Electronics, ECE",
            2026,
            skills,
            List.of("React", "TypeScript", "REST APIs", "Spring Boot", "MySQL"),
            LocalDate.now().minusDays(2)
        );

        createPosting(
            recruiter1,
            northstar,
            "Site Reliability Engineer Intern",
            PostingType.INTERNSHIP,
            "Bengaluru (Hybrid)",
            "42,000 / month",
            "Automate production container health checks, Kubernetes rollouts, Linux telemetry, and Python runbooks.",
            new BigDecimal("7.00"),
            "Computer Science, Information Technology, Electronics, ECE",
            2026,
            skills,
            List.of("Docker", "Kubernetes", "Linux", "CI/CD", "Python"),
            LocalDate.now().minusDays(5)
        );

        createPosting(
            recruiter1,
            northstar,
            "Software Test Automation Engineer",
            PostingType.JOB,
            "Hyderabad (Onsite)",
            "10.8 LPA",
            "Design resilient API contract suites with JUnit 5, automate regression checks in Git CI, and audit SQL query speed.",
            new BigDecimal("6.50"),
            "Computer Science, Information Technology, Electronics, ECE",
            2026,
            skills,
            List.of("Java", "JUnit 5", "Git", "REST APIs", "SQL Optimization"),
            LocalDate.now().minusDays(9)
        );

        PlacementDrive drive = new PlacementDrive();
        drive.setPosting(backendRole);
        drive.setRecruiter(recruiter1);
        drive.setTitle("Northstar Systems Campus Technical Assessment");
        drive.setDriveDate(Instant.now().plus(7, ChronoUnit.DAYS));
        drive.setLocationOrMode("Auditorium B & HackerRank Online");
        drive.setInstructions("Carry college ID card. 60-minute Java/SQL coding assessment followed by technical interviews.");
        placementDriveRepository.save(drive);
    }

    private User createUser(String email, String rawPassword, String fullName, Role role) {
        User user = new User();
        user.setEmail(email.trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setFullName(fullName);
        user.setRole(role);
        return userRepository.save(user);
    }

    private void addStudentSkills(StudentProfile profile, Map<String, Skill> skills, List<String> names) {
        for (String name : names) {
            Skill skill = skills.get(name.toLowerCase());
            if (skill != null) {
                StudentSkill ss = new StudentSkill();
                ss.setStudentProfile(profile);
                ss.setSkill(skill);
                studentSkillRepository.save(ss);
            }
        }
    }

    private JobPosting createPosting(
        User recruiter,
        CompanyProfile company,
        String title,
        PostingType type,
        String location,
        String compensation,
        String description,
        BigDecimal minCgpa,
        String eligibleDepartments,
        Integer eligibleYear,
        Map<String, Skill> skills,
        List<String> requiredNames
    ) {
        return createPosting(
            recruiter,
            company,
            title,
            type,
            location,
            compensation,
            description,
            minCgpa,
            eligibleDepartments,
            eligibleYear,
            skills,
            requiredNames,
            null
        );
    }

    private JobPosting createPosting(
        User recruiter,
        CompanyProfile company,
        String title,
        PostingType type,
        String location,
        String compensation,
        String description,
        BigDecimal minCgpa,
        String eligibleDepartments,
        Integer eligibleYear,
        Map<String, Skill> skills,
        List<String> requiredNames,
        LocalDate explicitDeadline
    ) {
        JobPosting posting = new JobPosting();
        posting.setRecruiter(recruiter);
        posting.setCompanyProfile(company);
        posting.setCompanyName(company.getCompanyName());
        posting.setTitle(title);
        posting.setPostingType(type);
        posting.setLocation(location);
        posting.setCompensation(compensation);
        posting.setDescription(description);
        posting.setStatus(PostingStatus.PUBLISHED);
        posting.setMinCgpa(minCgpa);
        posting.setEligibleDepartments(eligibleDepartments);
        posting.setEligibleGraduationYear(eligibleYear);
        int demoOffsetDays = title.contains("Backend API")
            ? 5
            : title.contains("Intern")
            ? 4
            : title.contains("Cloud")
            ? 16
            : 21;
        posting.setApplicationDeadline(explicitDeadline != null ? explicitDeadline : LocalDate.now().plusDays(demoOffsetDays));
        posting.setPublishedAt(Instant.now());
        posting = jobPostingRepository.save(posting);

        for (String name : requiredNames) {
            Skill skill = skills.get(name.toLowerCase());
            if (skill != null) {
                PostingSkill ps = new PostingSkill();
                ps.setPosting(posting);
                ps.setSkill(skill);
                postingSkillRepository.save(ps);
            }
        }
        return posting;
    }
}
