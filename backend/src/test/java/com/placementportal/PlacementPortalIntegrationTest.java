package com.placementportal;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.placementportal.entity.User;
import com.placementportal.enums.Role;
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
        // Admin self-registration is blocked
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

        // Apply once -> 201, duplicate -> 409
        MvcResult applyRes = mockMvc.perform(post("/api/postings/" + postingId + "/apply")
                .cookie(student.authCookie(), student.xsrfCookie())
                .header("X-XSRF-TOKEN", student.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"coverNote\":\"Excited to contribute to Java services\"}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("APPLIED"))
            .andReturn();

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

        // Recruiter 1 shortlists -> 200 and history recorded
        mockMvc.perform(patch("/api/recruiter/applications/" + applicationId + "/status")
                .cookie(recruiter1.authCookie(), recruiter1.xsrfCookie())
                .header("X-XSRF-TOKEN", recruiter1.xsrfToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"SHORTLISTED\",\"note\":\"Strong Java & MySQL baseline\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("SHORTLISTED"))
            .andExpect(jsonPath("$.history.length()").value(2));

        // Student sees SHORTLISTED and history
        mockMvc.perform(get("/api/applications/me")
                .cookie(student.authCookie()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].status").value("SHORTLISTED"))
            .andExpect(jsonPath("$[0].history.length()").value(2));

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
            .andReturn();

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
