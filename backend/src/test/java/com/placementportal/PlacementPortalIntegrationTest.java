package com.placementportal;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.placementportal.entity.JobPosting;
import com.placementportal.entity.User;
import com.placementportal.enums.Role;
import com.placementportal.repository.JobPostingRepository;
import com.placementportal.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlacementPortalIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobPostingRepository jobPostingRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private record Session(Cookie authCookie, Cookie xsrfCookie, String xsrfToken) {}

    private Session fetchCsrf(Cookie existingAuth) throws Exception {
        var builder = get("/api/auth/csrf");
        if (existingAuth != null) {
            builder.cookie(existingAuth);
        }
        MvcResult result = mockMvc.perform(builder)
            .andExpect(status().isOk())
            .andReturn();
        Cookie xsrfCookie = result.getResponse().getCookie("XSRF-TOKEN");
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return new Session(existingAuth, xsrfCookie, json.get("token").asText());
    }

    private Session register(String email, String fullName, Role role, String companyName) throws Exception {
        Session csrf = fetchCsrf(null);
        String body = """
            {
              "fullName": "%s",
              "email": "%s",
              "password": "Password!2026",
              "role": "%s",
              "companyName": %s,
              "department": "Computer Science",
              "graduationYear": 2026,
              "cgpa": 8.40
            }
            """.formatted(fullName, email, role.name(), companyName == null ? "null" : "\"" + companyName + "\"");

        MvcResult res = mockMvc.perform(post("/api/auth/register")
                .cookie(csrf.xsrfCookie())
                .header("X-XSRF-TOKEN", csrf.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isCreated())
            .andReturn();
        Cookie authCookie = res.getResponse().getCookie("PP_ACCESS_TOKEN");
        return fetchCsrf(authCookie);
    }

    private Session login(String email, String password) throws Exception {
        Session csrf = fetchCsrf(null);
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                .cookie(csrf.xsrfCookie())
                .header("X-XSRF-TOKEN", csrf.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
            .andExpect(status().isOk())
            .andReturn();
        return fetchCsrf(res.getResponse().getCookie("PP_ACCESS_TOKEN"));
    }

    @Test
    void fullWorkflowEndToEndWithOwnershipAndDuplicateProtection() throws Exception {
        // Health probe & Google config are publicly readable; admin self-registration is blocked
        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/auth/google-config"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.enabled").value(true))
            .andExpect(jsonPath("$.clientId").value("test-google-client-id"));

        Session anonCsrf = fetchCsrf(null);
        mockMvc.perform(post("/api/auth/register")
                .cookie(anonCsrf.xsrfCookie())
                .header("X-XSRF-TOKEN", anonCsrf.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Bad Admin\",\"email\":\"bad@admin.test\",\"password\":\"Password!2026\",\"role\":\"ADMIN\"}"))
            .andExpect(status().isForbidden());

        // Seed admin via backend repository
        User admin = new User();
        admin.setEmail("officer@test.edu");
        admin.setFullName("Placement Officer");
        admin.setPasswordHash(passwordEncoder.encode("AdminPass!2026"));
        admin.setRole(Role.ADMIN);
        userRepository.save(admin);

        Session recruiter1 = register("rec1@company.test", "Priya", Role.RECRUITER, "Northstar Labs");
        Session recruiter2 = register("rec2@company.test", "Vikram", Role.RECRUITER, "Kestrel Tech");
        Session student = register("student@college.test", "Aarav", Role.STUDENT, null);

        // Set student initial skills: Java (1) and MySQL (3)
        mockMvc.perform(put("/api/students/me/skills")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"skillIds\":[1,3]}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.skills.length()").value(2));

        // Recruiter 1 creates and publishes Java Developer Internship requiring Java(1), Spring Boot(2), MySQL(3), Git(4)
        MvcResult createPostingRes = mockMvc.perform(post("/api/recruiter/postings")
                .cookie(recruiter1.authCookie(), recruiter1.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter1.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Java Developer Internship",
                      "postingType": "INTERNSHIP",
                      "location": "Bengaluru",
                      "compensation": "35,000 / month",
                      "description": "Backend internship working with Spring Boot and MySQL.",
                      "minCgpa": 7.50,
                      "eligibleDepartments": ["Computer Science"],
                      "eligibleGraduationYear": 2026,
                      "requiredSkillIds": [1, 2, 3, 4],
                      "hiringRounds": ["Resume Screening", "Online OA", "Technical Round 1", "System Design", "HR Final"],
                      "publishImmediately": true
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("PUBLISHED"))
            .andReturn();

        long postingId = objectMapper.readTree(createPostingRes.getResponse().getContentAsString()).get("id").asLong();

        // Student checks details -> 50% match, roadmap has Spring Boot & Git
        MvcResult detailRes = mockMvc.perform(get("/api/postings/" + postingId)
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.skillMatch.matchPercentage").value(50))
            .andExpect(jsonPath("$.eligibility.eligible").value(true))
            .andExpect(jsonPath("$.roadmap.items.length()").value(2))
            .andReturn();

        JsonNode detailJson = objectMapper.readTree(detailRes.getResponse().getContentAsString());
        long missingSkillId = detailJson.get("roadmap").get("items").get(0).get("skillId").asLong();
        long resourceId = detailJson.get("roadmap").get("items").get(0).get("resources").get(0).get("id").asLong();

        // Complete one roadmap task
        mockMvc.perform(put("/api/students/me/roadmap-progress")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"postingId\":" + postingId + ",\"skillId\":" + missingSkillId + ",\"learningResourceId\":" + resourceId + ",\"completed\":true}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.completedTasks").value(1));

        // Verify persisted on reload
        mockMvc.perform(get("/api/postings/" + postingId)
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.roadmap.completedTasks").value(1));

        // Student adds Spring Boot (2) -> score becomes 75%
        mockMvc.perform(put("/api/students/me/skills")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"skillIds\":[1,2,3]}"))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/postings/" + postingId)
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.skillMatch.matchPercentage").value(75));

        // Applying without a resume or ATS score > 80% is rejected with 403
        mockMvc.perform(post("/api/postings/" + postingId + "/apply")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"coverNote\":\"Trying before uploading resume\"}"))
            .andExpect(status().isForbidden());

        // Weak resume (< 80% ATS) also blocks applying with 403
        byte[] weakPdf = buildPdfBytes("Aarav Mehta", "Looking for job.");
        MockMultipartFile weakResume = new MockMultipartFile("file", "weak.pdf", "application/pdf", weakPdf);
        mockMvc.perform(multipart("/api/students/me/ats-check/upload")
                .file(weakResume)
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.eligibleToApply").value(false))
            .andExpect(jsonPath("$.deficits").isNotEmpty());

        mockMvc.perform(post("/api/postings/" + postingId + "/apply")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"coverNote\":\"Trying with low ATS score\"}"))
            .andExpect(status().isForbidden());

        // Upload photo and strong engineering resume (> 80% ATS) -> unlocks apply
        MockMultipartFile photoFile = new MockMultipartFile(
            "file", "avatar.png", "image/png", new byte[]{(byte) 137, 80, 78, 71, 13, 10, 26, 10}
        );
        byte[] strongPdf = buildPdfBytes(
            "Aarav Mehta - Software Engineer",
            "Email: aarav@test.edu | Phone: +91 98765 43210 | github.com/aarav | linkedin.com/in/aarav",
            "SUMMARY",
            "Final-year Computer Science student specializing in Java, Spring Boot, MySQL, React, and Docker.",
            "EDUCATION",
            "B.Tech Computer Science, 2026 | CGPA: 8.60 / 10.0",
            "TECHNICAL SKILLS",
            "Java, Spring Boot, MySQL, SQL, Hibernate & JPA, REST APIs, Git, Docker, React, TypeScript, JUnit 5, CI/CD",
            "EXPERIENCE",
            "Software Engineering Intern, CloudCraft Labs (May 2025 - Jul 2025)",
            "- Engineered REST APIs with Spring Boot and MySQL, reducing p95 response latency by 42% for 1200+ daily users.",
            "- Automated JUnit 5 integration tests and Docker Compose builds across CI/CD pipelines.",
            "PROJECTS",
            "PlacementPath Smart Portal | Java, Spring Boot, MySQL, React, Tailwind CSS",
            "- Architected role-based workflows handling 500+ student profiles and optimized SQL queries 3x faster.",
            "- Implemented JWT authentication and automated skill-gap roadmaps achieving 98% test pass reliability.",
            "CERTIFICATIONS & ACHIEVEMENTS",
            "- Oracle Certified Associate Java Programmer & AWS Cloud Practitioner (Coursera / Udemy)",
            "- Finalist at Smart India Hackathon 2025 among 250+ university teams; delivered top 5% coding rank."
        );
        MockMultipartFile strongResumeFile = new MockMultipartFile("file", "tharun-resume.pdf", "application/pdf", strongPdf);

        MvcResult photoRes = mockMvc.perform(multipart("/api/students/me/photo")
                .file(photoFile)
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.hasPhoto").value(true))
            .andReturn();

        long studentUserId = objectMapper.readTree(photoRes.getResponse().getContentAsString()).get("userId").asLong();

        mockMvc.perform(multipart("/api/students/me/resume")
                .file(strongResumeFile)
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.hasResume").value(true))
            .andExpect(jsonPath("$.resumeFilename").value("tharun-resume.pdf"))
            .andExpect(jsonPath("$.atsEligibleToApply").value(true));

        mockMvc.perform(get("/api/students/me/ats-report")
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.ragEngine").isString())
            .andExpect(jsonPath("$.ragSummary").isString())
            .andExpect(jsonPath("$.ragSources.length()").isNotEmpty());

        // Before applying, the student sees the posting in both opportunities and recommendations
        mockMvc.perform(get("/api/postings")
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].id").value(postingId));

        mockMvc.perform(get("/api/students/me/recommendations")
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].id").value(postingId));

        // Apply once -> 201, duplicate -> 409
        MvcResult applyRes = mockMvc.perform(post("/api/postings/" + postingId + "/apply")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"coverNote\":\"Excited to contribute to Java services\"}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("APPLIED"))
            .andReturn();

        // After applying, the posting is hidden from the student's opportunities and recommendations
        mockMvc.perform(get("/api/postings")
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(get("/api/students/me/recommendations")
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(0));

        // Public/anonymous visitors still see the published opportunity
        mockMvc.perform(get("/api/postings"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1));

        long applicationId = objectMapper.readTree(applyRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/postings/" + postingId + "/apply")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isConflict());

        // Recruiter 2 cannot manage Recruiter 1's posting or applicants -> 403
        mockMvc.perform(get("/api/recruiter/postings/" + postingId + "/applicants")
                .cookie(recruiter2.authCookie()))
            .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/recruiter/applications/" + applicationId + "/status")
                .cookie(recruiter2.authCookie(), recruiter2.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter2.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"SHORTLISTED\"}"))
            .andExpect(status().isForbidden());

        // Recruiter 1 shortlists -> 200 and history recorded; advances custom hiring round
        mockMvc.perform(patch("/api/recruiter/applications/" + applicationId + "/status")
                .cookie(recruiter1.authCookie(), recruiter1.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter1.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"SHORTLISTED\",\"note\":\"Strong Java & MySQL baseline\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("SHORTLISTED"))
            .andExpect(jsonPath("$.hiringRounds.length()").value(5))
            .andExpect(jsonPath("$.currentRoundIndex").value(1))
            .andExpect(jsonPath("$.history.length()").value(2));

        mockMvc.perform(patch("/api/recruiter/applications/" + applicationId + "/status")
                .cookie(recruiter1.authCookie(), recruiter1.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter1.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"SHORTLISTED\",\"note\":\"Cleared Online OA\",\"currentRoundIndex\":2}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.currentRoundIndex").value(2));

        // Student sees SHORTLISTED, custom 5 rounds, and updated currentRoundIndex
        mockMvc.perform(get("/api/applications/me")
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].status").value("SHORTLISTED"))
            .andExpect(jsonPath("$[0].hiringRounds.length()").value(5))
            .andExpect(jsonPath("$[0].currentRoundIndex").value(2))
            .andExpect(jsonPath("$[0].history.length()").value(3));

        // Admin dashboard reflects counts & Git missing once
        Session adminSession = login("officer@test.edu", "AdminPass!2026");
        MvcResult adminRes = mockMvc.perform(get("/api/admin/dashboard")
                .cookie(adminSession.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.publishedOpenings").value(1))
            .andExpect(jsonPath("$.totalApplications").value(1))
            .andExpect(jsonPath("$.shortlistedCount").value(1))
            .andExpect(jsonPath("$.commonMissingSkills[0].skillName").value("Git"))
            .andExpect(jsonPath("$.commonMissingSkills[0].missingApplicationCount").value(1))
            .andExpect(jsonPath("$.dailyApplicationTrend.length()").value(1))
            .andExpect(jsonPath("$.topHiringCompanies[0].companyName").value("Northstar Labs"))
            .andExpect(jsonPath("$.skillDemandSupply.length()").isNotEmpty())
            .andReturn();

        mockMvc.perform(get("/api/recruiter/analytics").cookie(recruiter1.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].postingId").value(postingId))
            .andExpect(jsonPath("$[0].shortlistedCount").value(1));

        mockMvc.perform(get("/api/admin/students").cookie(adminSession.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].email").value("student@college.test"))
            .andExpect(jsonPath("$[0].hasResume").value(true));

        mockMvc.perform(get("/api/admin/recruiters").cookie(adminSession.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2));

        mockMvc.perform(get("/api/admin/openings").cookie(adminSession.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value(postingId));

        mockMvc.perform(get("/api/admin/applications").param("status", "SHORTLISTED").cookie(adminSession.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].status").value("SHORTLISTED"))
            .andExpect(jsonPath("$[0].studentEmail").value("student@college.test"));

        mockMvc.perform(get("/api/admin/department-report").cookie(adminSession.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].department").value("Computer Science"));

        mockMvc.perform(post("/api/admin/openings/" + postingId + "/broadcast")
                .cookie(adminSession.authCookie(), adminSession.xsrfCookie())
                .header("X-XSRF-TOKEN", adminSession.xsrfToken()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.postingId").value(postingId));

        // Recruiter saves interview evaluation scorecard and clones posting
        mockMvc.perform(patch("/api/recruiter/applications/" + applicationId + "/evaluation")
                .cookie(recruiter1.authCookie(), recruiter1.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter1.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"dsaScore\":9,\"systemDesignScore\":8,\"hrScore\":9,\"evaluationSummary\":\"Strong round\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.dsaScore").value(9));

        mockMvc.perform(post("/api/recruiter/postings/" + postingId + "/clone")
                .cookie(recruiter1.authCookie(), recruiter1.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter1.xsrfToken()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("DRAFT"));

        // Recruiter approval gate blocks unverified recruiter from publishing until Admin approves
        Long rec2Id = userRepository.findByEmailIgnoreCase("rec2@company.test").orElseThrow().getId();
        mockMvc.perform(patch("/api/admin/recruiters/" + rec2Id + "/verify")
                .param("verified", "false")
                .cookie(adminSession.authCookie(), adminSession.xsrfCookie())
                .header("X-XSRF-TOKEN", adminSession.xsrfToken()))
            .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/recruiter/postings")
                .cookie(recruiter2.authCookie(), recruiter2.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter2.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Blocked Role",
                      "postingType": "JOB",
                      "location": "Remote",
                      "description": "Should require admin approval first.",
                      "requiredSkillIds": [1],
                      "publishImmediately": true
                    }
                    """))
            .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/admin/recruiters/" + rec2Id + "/verify")
                .param("verified", "true")
                .cookie(adminSession.authCookie(), adminSession.xsrfCookie())
                .header("X-XSRF-TOKEN", adminSession.xsrfToken()))
            .andExpect(status().isNoContent());

        // Alumni Referral & Mentorship Network on Partner Company
        Long rec1Id = userRepository.findByEmailIgnoreCase("rec1@company.test").orElseThrow().getId();
        mockMvc.perform(post("/api/companies/" + rec1Id + "/insights")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "graduationYear": 2025,
                      "currentRole": "Backend SDE",
                      "insightType": "INTERVIEW_EXPERIENCE",
                      "roundDetails": "DSA + Spring Boot concurrency round.",
                      "resumeTips": "Highlight measurable latency benchmarks.",
                      "referralAvailable": true
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.referralAvailable").value(true));

        mockMvc.perform(get("/api/companies/" + rec1Id + "/insights"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].currentRole").value("Backend SDE"));

        // Admin Proctoring Logs, Placement Policy Engine, and Automated Drive Reminders
        mockMvc.perform(get("/api/admin/proctoring-logs").cookie(adminSession.authCookie()))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/policy").cookie(adminSession.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.lockAfterSelection").value(true));

        mockMvc.perform(get("/api/policy").cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.policy.maxCoreOffers").value(1));

        mockMvc.perform(post("/api/admin/drives/send-reminders")
                .cookie(adminSession.authCookie(), adminSession.xsrfCookie())
                .header("X-XSRF-TOKEN", adminSession.xsrfToken()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.digestMessage").isString());

        assertThat(adminRes.getResponse().getContentAsString()).contains("Git");

        // Media access checks (student owner & applied recruiter allowed, other recruiter forbidden)
        mockMvc.perform(get("/api/students/" + studentUserId + "/photo")
                .cookie(student.authCookie()))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/students/" + studentUserId + "/resume")
                .cookie(recruiter1.authCookie()))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/students/" + studentUserId + "/resume")
                .cookie(recruiter2.authCookie()))
            .andExpect(status().isForbidden());

        // Recruiter schedules a drive earlier the same day -> student drive calendar still lists it
        String sameDayEarlier = java.time.Instant.now().minusSeconds(7200).toString();
        mockMvc.perform(post("/api/recruiter/drives")
                .cookie(recruiter1.authCookie(), recruiter1.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter1.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "postingId": %d,
                      "title": "Technical Assessment",
                      "driveDate": "%s",
                      "locationOrMode": "Branch - 5",
                      "instructions": "Please be on time for assessment"
                    }
                    """.formatted(postingId, sameDayEarlier)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.title").value("Technical Assessment"));

        mockMvc.perform(get("/api/drives")
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].title").value("Technical Assessment"));

        // Student received unread notifications for shortlist, round advancement, and newly scheduled drive
        mockMvc.perform(get("/api/notifications")
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.unreadCount").value(3))
            .andExpect(jsonPath("$.items.length()").value(3));

        mockMvc.perform(post("/api/notifications/read-all")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.unreadCount").value(0));
    }

    @Test
    void missedOpportunitiesAndSessionTouchFlow() throws Exception {
        Session recruiter = register("missed.rec@test.edu", "Missed Rec", Role.RECRUITER, "MissedCorp");
        Session student = register("missed.stu@test.edu", "Missed Stu", Role.STUDENT, null);

        MvcResult createRes = mockMvc.perform(post("/api/recruiter/postings")
                .cookie(recruiter.authCookie(), recruiter.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Expired Campus Analyst",
                      "postingType": "JOB",
                      "location": "Pune",
                      "compensation": "11 LPA",
                      "description": "Closed role used to verify missed opportunities separation.",
                      "minCgpa": 7.0,
                      "eligibleDepartments": ["Computer Science"],
                      "eligibleGraduationYear": 2026,
                      "requiredSkillIds": [1, 3],
                      "publishImmediately": true
                    }
                    """))
            .andExpect(status().isCreated())
            .andReturn();
        long expiredId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();

        JobPosting posting = jobPostingRepository.findById(expiredId).orElseThrow();
        posting.setApplicationDeadline(java.time.LocalDate.now().minusDays(3));
        jobPostingRepository.save(posting);

        // Excluded from active opportunities and recommendations
        mockMvc.perform(get("/api/postings").cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.id == " + expiredId + ")]").isEmpty());

        mockMvc.perform(get("/api/students/me/recommendations").cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.id == " + expiredId + ")]").isEmpty());

        // Listed in student missed opportunities with negative daysRemaining
        mockMvc.perform(get("/api/students/me/missed-opportunities").cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value(expiredId))
            .andExpect(jsonPath("$[0].daysRemaining").value(-3));

        // Applying after deadline is rejected
        mockMvc.perform(post("/api/postings/" + expiredId + "/apply")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"coverNote\":\"Late attempt\"}"))
            .andExpect(status().isBadRequest());

        // Sliding session touch endpoint refreshes auth cookie for active user
        MvcResult touchRes = mockMvc.perform(post("/api/auth/touch")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken()))
            .andExpect(status().isNoContent())
            .andReturn();
        assertThat(touchRes.getResponse().getHeader("Set-Cookie")).contains("PP_ACCESS_TOKEN=");
    }

    private byte[] buildPdfBytes(String... lines) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(font, 10);
                cs.setLeading(14f);
                cs.newLineAtOffset(40, 750);
                for (String line : lines) {
                    cs.showText(line);
                    cs.newLine();
                }
                cs.endText();
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
