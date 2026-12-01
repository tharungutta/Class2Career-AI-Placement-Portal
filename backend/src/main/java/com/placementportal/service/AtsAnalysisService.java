package com.placementportal.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.placementportal.dto.AtsCategoryScoreDto;
import com.placementportal.dto.AtsDeficitDto;
import com.placementportal.dto.AtsRagSourceDto;
import com.placementportal.dto.AtsReportDto;
import com.placementportal.entity.CompanyAlumniInsight;
import com.placementportal.entity.JobPosting;
import com.placementportal.entity.PostingSkill;
import com.placementportal.entity.Skill;
import com.placementportal.entity.StudentProfile;
import com.placementportal.enums.PostingStatus;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.CompanyAlumniInsightRepository;
import com.placementportal.repository.JobPostingRepository;
import com.placementportal.repository.PostingSkillRepository;
import com.placementportal.repository.SkillRepository;
import com.placementportal.repository.StudentProfileRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@Service
public class AtsAnalysisService {

    public static final double PASSING_ATS_THRESHOLD = 80.0;

    private static final Pattern EMAIL_PATTERN = Pattern.compile("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}");
    private static final Pattern PHONE_PATTERN = Pattern.compile("(?:\\+?\\d{1,3}[\\s.-]?)?(?:\\(?\\d{3,5}\\)?[\\s.-]?)?\\d{3,5}[\\s.-]?\\d{4,5}");
    private static final Pattern METRIC_PATTERN = Pattern.compile("(\\d+(?:\\.\\d+)?\\s*%|\\d+\\s*ms|\\d+\\s*x\\b|\\b\\d{2,}\\+?|reduced|improved|increased|accelerated|saved)", Pattern.CASE_INSENSITIVE);
    private static final List<String> ACTION_VERBS = List.of(
        "architected", "built", "designed", "developed", "implemented", "engineered",
        "optimized", "automated", "deployed", "integrated", "led", "mentored", "delivered",
        "refactored", "tested", "accelerated", "reduced"
    );
    private static final List<String> CORE_TECH_ALIASES = List.of(
        "java", "spring boot", "spring", "mysql", "sql", "git", "react", "typescript",
        "javascript", "rest api", "rest apis", "docker", "python", "hibernate", "jpa",
        "junit", "tailwind", "linux", "kubernetes", "system design", "ci/cd", "maven",
        "gradle", "microservices", "html", "css", "node", "aws", "algorithms", "data structures"
    );

    private final StudentProfileRepository studentProfileRepository;
    private final SkillRepository skillRepository;
    private final JobPostingRepository jobPostingRepository;
    private final PostingSkillRepository postingSkillRepository;
    private final CompanyAlumniInsightRepository alumniInsightRepository;
    private final ObjectMapper objectMapper;
    private final String geminiApiKey;
    private final String geminiModel;
    private final HttpClient httpClient;

    @Autowired
    public AtsAnalysisService(
        StudentProfileRepository studentProfileRepository,
        SkillRepository skillRepository,
        JobPostingRepository jobPostingRepository,
        PostingSkillRepository postingSkillRepository,
        CompanyAlumniInsightRepository alumniInsightRepository,
        ObjectMapper objectMapper,
        @Value("${app.gemini.api-key:}") String geminiApiKey,
        @Value("${app.gemini.model:gemini-3-flash-preview}") String geminiModel
    ) {
        this.studentProfileRepository = studentProfileRepository;
        this.skillRepository = skillRepository;
        this.jobPostingRepository = jobPostingRepository;
        this.postingSkillRepository = postingSkillRepository;
        this.alumniInsightRepository = alumniInsightRepository;
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey != null ? geminiApiKey.trim() : "";
        this.geminiModel = (geminiModel != null && !geminiModel.isBlank()) ? geminiModel.trim() : "gemini-3-flash-preview";
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    public AtsAnalysisService(
        StudentProfileRepository studentProfileRepository,
        SkillRepository skillRepository,
        JobPostingRepository jobPostingRepository,
        PostingSkillRepository postingSkillRepository,
        ObjectMapper objectMapper
    ) {
        this(studentProfileRepository, skillRepository, jobPostingRepository, postingSkillRepository, null, objectMapper, "", "gemini-3-flash-preview");
    }

    @Transactional(readOnly = true)
    public AtsReportDto getLatestReport(Long userId) {
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        if (profile.getResumeData() == null || profile.getResumeData().length == 0) {
            throw new BadRequestException("Upload a PDF or Word resume first to run your ATS audit.");
        }

        if (profile.getAtsReportJson() != null && !profile.getAtsReportJson().isBlank()) {
            try {
                return objectMapper.readValue(profile.getAtsReportJson(), AtsReportDto.class);
            } catch (JsonProcessingException ignored) {
                // Recompute cleanly if cached JSON schema changed
            }
        }
        return evaluateAndPersist(profile);
    }

    @Transactional
    public AtsReportDto analyzeProfileResume(Long userId, MultipartFile uploadedFile) {
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        if (uploadedFile != null && !uploadedFile.isEmpty()) {
            StudentService.validateResumeFile(uploadedFile);
            try {
                profile.setResumeData(uploadedFile.getBytes());
            } catch (IOException ex) {
                throw new BadRequestException("Could not read uploaded resume file");
            }
            String filename = StudentService.sanitizeFilename(uploadedFile.getOriginalFilename(), "resume.pdf");
            String contentType = uploadedFile.getContentType() != null ? uploadedFile.getContentType().toLowerCase() : "application/pdf";
            profile.setResumeFilename(filename);
            profile.setResumeContentType(contentType);
            profile.setResumeUpdatedAt(Instant.now());
        } else if (profile.getResumeData() == null || profile.getResumeData().length == 0) {
            throw new BadRequestException("Select a PDF or Word resume to analyze, or upload one on your profile first.");
        }

        return evaluateAndPersist(profile);
    }

    @Transactional
    public AtsReportDto evaluateAndPersist(StudentProfile profile) {
        String filename = profile.getResumeFilename() != null ? profile.getResumeFilename() : "resume.pdf";
        String extracted = extractText(profile.getResumeData(), filename, profile.getResumeContentType());
        AtsReportDto report = evaluateText(profile, extracted, filename);

        profile.setAtsScore(BigDecimal.valueOf(report.score()).setScale(2, RoundingMode.HALF_UP));
        profile.setAtsGrade(report.grade());
        profile.setAtsAnalyzedAt(report.analyzedAt());
        try {
            profile.setAtsReportJson(objectMapper.writeValueAsString(report));
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to serialize ATS report", ex);
        }
        studentProfileRepository.saveAndFlush(profile);
        return report;
    }

    public AtsReportDto evaluateText(StudentProfile profile, String rawText, String filename) {
        String normalized = rawText == null ? "" : rawText.replaceAll("\\r\\n?", "\n").trim();
        String lower = normalized.toLowerCase(Locale.ROOT);
        int wordCount = normalized.isEmpty() ? 0 : normalized.split("\\s+").length;

        List<Skill> catalogSkills = skillRepository.findAllByOrderByCategoryAscNameAsc();
        Set<String> targetKeywords = collectTargetKeywords(catalogSkills);

        List<String> matchedKeywords = new ArrayList<>();
        List<String> recommendedKeywords = new ArrayList<>();

        for (Skill skill : catalogSkills) {
            String skillLower = skill.getName().toLowerCase(Locale.ROOT);
            if (containsKeyword(lower, skillLower)) {
                matchedKeywords.add(skill.getName());
            } else if (targetKeywords.contains(skillLower)) {
                recommendedKeywords.add(skill.getName());
            }
        }
        for (String extra : CORE_TECH_ALIASES) {
            if (containsKeyword(lower, extra) && matchedKeywords.stream().noneMatch(m -> m.equalsIgnoreCase(extra))) {
                matchedKeywords.add(capitalizeWords(extra));
            }
        }
        if (recommendedKeywords.size() < 6) {
            for (Skill skill : catalogSkills) {
                if (matchedKeywords.stream().noneMatch(m -> m.equalsIgnoreCase(skill.getName()))
                    && !recommendedKeywords.contains(skill.getName())) {
                    recommendedKeywords.add(skill.getName());
                    if (recommendedKeywords.size() >= 8) break;
                }
            }
        }

        List<AtsCategoryScoreDto> categories = new ArrayList<>();
        List<AtsDeficitDto> deficits = new ArrayList<>();
        List<String> detectedSections = new ArrayList<>();

        // 1. Keywords & Technical Skills (max 20)
        double kwMax = 20.0;
        double kwScore = kwMax;
        int kwDed = 0;
        int matchedCount = matchedKeywords.size();
        if (matchedCount < 4) {
            double pts = matchedCount == 0 ? 11.0 : 7.0;
            kwScore -= pts;
            kwDed++;
            deficits.add(new AtsDeficitDto("keywords", "Keywords & Technical Skills",
                "Low density of core engineering keywords (" + matchedCount + " detected).",
                "Include stack keywords matched to target roles such as Java, Spring Boot, MySQL, REST APIs, React, Git, and Docker.",
                pts, "High Impact"));
        } else if (matchedCount < 8) {
            kwScore -= 3.5;
            kwDed++;
            deficits.add(new AtsDeficitDto("keywords", "Keywords & Technical Skills",
                "Moderate skill coverage — recruiters scan for at least 8–10 core stack keywords.",
                "Add missing role-relevant tools like " + String.join(", ", recommendedKeywords.stream().limit(4).toList()) + ".",
                3.5, "Medium Impact"));
        }
        boolean hasDbKeyword = containsAny(lower, "mysql", "sql", "postgres", "mongodb", "database", "hibernate", "jpa");
        if (!hasDbKeyword) {
            kwScore -= 3.0;
            kwDed++;
            deficits.add(new AtsDeficitDto("keywords", "Keywords & Technical Skills",
                "No database or persistence keywords detected.",
                "Highlight SQL/MySQL, schema design, indexing, or Hibernate/JPA experience.",
                3.0, "High Impact"));
        }
        boolean hasTooling = containsAny(lower, "git", "docker", "junit", "ci/cd", "maven", "linux", "kubernetes", "testing");
        if (!hasTooling) {
            kwScore -= 2.5;
            kwDed++;
            deficits.add(new AtsDeficitDto("keywords", "Keywords & Technical Skills",
                "Sparse DevOps, testing, or version-control tooling keywords.",
                "Mention Git workflows, JUnit 5 tests, Docker containers, or CI/CD pipelines.",
                2.5, "Medium Impact"));
        }
        categories.add(category("keywords", "Keywords & Skills", kwScore, kwMax, kwDed));

        // 2. Profile, Contact & Role Alignment (max 15)
        double profMax = 15.0;
        double profScore = profMax;
        int profDed = 0;
        boolean hasEmail = EMAIL_PATTERN.matcher(normalized).find();
        boolean hasPhone = PHONE_PATTERN.matcher(normalized).find();
        if (!hasEmail || !hasPhone) {
            double pts = (!hasEmail && !hasPhone) ? 5.0 : 2.5;
            profScore -= pts;
            profDed++;
            deficits.add(new AtsDeficitDto("profile", "Profile & Contact Match",
                "Incomplete contact header (" + (!hasEmail ? "email missing" : "phone number missing") + ").",
                "Place your email address, phone number, and city at the top in plain selectable text (not inside an image).",
                pts, "High Impact"));
        }
        boolean hasLinks = containsAny(lower, "github", "linkedin", "portfolio", "http://", "https://");
        if (!hasLinks) {
            profScore -= 3.0;
            profDed++;
            deficits.add(new AtsDeficitDto("profile", "Profile & Contact Match",
                "No GitHub, LinkedIn, or live portfolio URL found.",
                "Add clickable GitHub and LinkedIn links so recruiters and ATS parsers verify code samples.",
                3.0, "Medium Impact"));
        }
        boolean hasSummary = containsAny(lower, "summary", "objective", "profile", "about", "software engineer", "developer", "intern");
        if (!hasSummary) {
            profScore -= 2.0;
            profDed++;
            deficits.add(new AtsDeficitDto("profile", "Profile & Contact Match",
                "Missing concise role headline or career summary.",
                "Open with a 2–3 line summary naming your target role, primary stack, and graduation cohort.",
                2.0, "Medium Impact"));
        }
        categories.add(category("profile", "Profile & Contact Match", profScore, profMax, profDed));

        // 3. Education & Academic Standing (max 12)
        double eduMax = 12.0;
        double eduScore = eduMax;
        int eduDed = 0;
        boolean hasEducation = containsAny(lower, "education", "b.tech", "b.e", "bachelor", "university", "institute", "college", "degree");
        if (hasEducation) {
            detectedSections.add("Education");
        } else {
            eduScore -= 7.0;
            eduDed++;
            deficits.add(new AtsDeficitDto("education", "Education & CGPA",
                "No clear Education section or degree details found.",
                "Add an 'Education' heading listing your degree, branch, university, and graduation year.",
                7.0, "High Impact"));
        }
        boolean hasCgpaOrYear = containsAny(lower, "cgpa", "gpa", "2024", "2025", "2026", "2027", "percentage");
        if (!hasCgpaOrYear) {
            eduScore -= 3.0;
            eduDed++;
            deficits.add(new AtsDeficitDto("education", "Education & CGPA",
                "Academic score (CGPA) or graduation year missing.",
                "State your current CGPA (e.g., 8.5/10.0) and expected graduation year for campus eligibility filters.",
                3.0, "Medium Impact"));
        }
        categories.add(category("education", "Education", eduScore, eduMax, eduDed));

        // 4. Experience / Internships (max 12)
        double expMax = 12.0;
        double expScore = expMax;
        int expDed = 0;
        boolean hasExperience = containsAny(lower, "experience", "internship", "intern ", "trainee", "work history", "freelance", "open source");
        if (hasExperience) {
            detectedSections.add("Experience");
            if (!containsAny(lower, "intern", "developer", "engineer", "analyst", "lead", "contributor")) {
                expScore -= 3.0;
                expDed++;
                deficits.add(new AtsDeficitDto("experience", "Experience & Internships",
                    "Experience section lacks clear role titles.",
                    "Include explicit role titles (e.g., 'Software Engineering Intern') alongside dates.",
                    3.0, "Medium Impact"));
            }
        } else {
            expScore -= 6.5;
            expDed++;
            deficits.add(new AtsDeficitDto("experience", "Experience & Internships",
                "No internships, industrial training, or freelance experience listed.",
                "Add internships, campus technical leadership, open-source PRs, or freelance builds with dates.",
                6.5, "High Impact"));
        }
        categories.add(category("experience", "Experience", expScore, expMax, expDed));

        // 5. Projects & Quantified Impact (max 16)
        double projMax = 16.0;
        double projScore = projMax;
        int projDed = 0;
        boolean hasProjects = containsAny(lower, "project", "projects", "application", "portal", "platform", "system");
        if (hasProjects) {
            detectedSections.add("Projects");
        } else {
            projScore -= 8.0;
            projDed++;
            deficits.add(new AtsDeficitDto("projects", "Projects & Impact",
                "Missing dedicated technical Projects section.",
                "Feature 2–3 substantial software projects naming the stack, architecture, and live/GitHub link.",
                8.0, "High Impact"));
        }
        Matcher metricMatcher = METRIC_PATTERN.matcher(normalized);
        int metricHits = 0;
        while (metricMatcher.find()) {
            metricHits++;
        }
        if (metricHits < 2) {
            double pts = metricHits == 0 ? 5.0 : 2.5;
            projScore -= pts;
            projDed++;
            deficits.add(new AtsDeficitDto("projects", "Projects & Impact",
                "Project outcomes lack quantified performance or adoption metrics.",
                "Quantify results with percentages, latency numbers, test counts, or user scale (e.g., 'reduced query time by 42%').",
                pts, "High Impact"));
        }
        categories.add(category("projects", "Projects & Impact", projScore, projMax, projDed));

        // 6. Formatting & Structure (max 10)
        double fmtMax = 10.0;
        double fmtScore = fmtMax;
        int fmtDed = 0;
        boolean hasSkillsSection = containsAny(lower, "skills", "technologies", "tech stack", "programming");
        if (hasSkillsSection) {
            detectedSections.add("Skills");
        } else {
            fmtScore -= 3.0;
            fmtDed++;
            deficits.add(new AtsDeficitDto("formatting", "Formatting & Structure",
                "No clear Skills section header detected.",
                "Group skills under a standard 'Technical Skills' header so ATS parsers index them reliably.",
                3.0, "High Impact"));
        }
        if (wordCount < 140) {
            double pts = wordCount < 60 ? 6.0 : 3.5;
            fmtScore -= pts;
            fmtDed++;
            deficits.add(new AtsDeficitDto("formatting", "Formatting & Structure",
                "Resume text is too sparse (" + wordCount + " readable words extracted).",
                "Target 300–650 selectable words with clear section headers and avoid text baked into images.",
                pts, "High Impact"));
        } else if (wordCount > 1150) {
            fmtScore -= 2.0;
            fmtDed++;
            deficits.add(new AtsDeficitDto("formatting", "Formatting & Structure",
                "Resume exceeds ideal single-page or crisp two-page density (" + wordCount + " words).",
                "Tighten verbose bullets to concise single-line impact statements.",
                2.0, "Medium Impact"));
        }
        categories.add(category("formatting", "Formatting", fmtScore, fmtMax, fmtDed));

        // 7. Certifications & Continuous Learning (max 8)
        double certMax = 8.0;
        double certScore = certMax;
        int certDed = 0;
        boolean hasCert = containsAny(lower, "certification", "certifications", "certificate", "certified", "coursera", "udemy", "nptel", "aws", "oracle", "google", "hackerrank");
        if (hasCert) {
            detectedSections.add("Certifications");
        } else {
            certScore -= 4.5;
            certDed++;
            deficits.add(new AtsDeficitDto("certifications", "Certifications",
                "No industry certifications or verified learning platforms listed.",
                "Include verified credentials or coursework from Coursera, NPTEL, Oracle, AWS, or Udemy.",
                4.5, "Medium Impact"));
        }
        categories.add(category("certifications", "Certifications", certScore, certMax, certDed));

        // 8. Achievements & Action Verbs (max 7)
        double achMax = 7.0;
        double achScore = achMax;
        int achDed = 0;
        long verbCount = ACTION_VERBS.stream().filter(v -> containsKeyword(lower, v)).count();
        if (verbCount < 3) {
            double pts = verbCount == 0 ? 3.5 : 2.0;
            achScore -= pts;
            achDed++;
            deficits.add(new AtsDeficitDto("achievements", "Achievements & Verbs",
                "Few engineering action verbs (" + verbCount + " detected).",
                "Start bullets with strong verbs like Engineered, Architected, Automated, Optimized, or Deployed.",
                pts, "Medium Impact"));
        }
        boolean hasAward = containsAny(lower, "achievement", "achievements", "award", "hackathon", "winner", "finalist", "rank", "top ", "scholarship");
        if (hasAward) {
            detectedSections.add("Achievements");
        } else {
            achScore -= 2.0;
            achDed++;
            deficits.add(new AtsDeficitDto("achievements", "Achievements & Verbs",
                "No hackathons, coding ranks, or measurable achievements highlighted.",
                "Add a concise Achievements section showcasing hackathons, coding contest ranks, or academic honors.",
                2.0, "Medium Impact"));
        }
        categories.add(category("achievements", "Achievements", achScore, achMax, achDed));

        double rawTotal = categories.stream().mapToDouble(AtsCategoryScoreDto::score).sum();
        double finalScore = roundOneDecimal(Math.max(0.0, Math.min(100.0, rawTotal)));
        double pointsDeducted = roundOneDecimal(100.0 - finalScore);
        boolean eligible = finalScore > PASSING_ATS_THRESHOLD;
        String grade = computeGrade(finalScore);

        String verdict;
        if (eligible) {
            verdict = "ATS-ready resume (" + finalScore + "%): strong keyword coverage, clear sections, and quantified project impact. Company applications are unlocked.";
        } else if (finalScore >= 65.0) {
            verdict = "Close to the 80% threshold (" + finalScore + "%). Address the high-impact fixes and missing keywords below to unlock company applications.";
        } else {
            verdict = "Major ATS gaps detected (" + finalScore + "%). Add structured sections, quantified project outcomes, and technical keywords before applying.";
        }

        List<AtsRagSourceDto> ragSources = retrieveRagSources(lower, catalogSkills, matchedKeywords);
        List<String> groundedRecommendations = buildGroundedRecommendations(ragSources, matchedKeywords, recommendedKeywords);

        // Ground role-specific keyword deficits strictly against top retrieved active postings
        List<AtsRagSourceDto> topJobSources = ragSources.stream()
            .filter(s -> "JOB_POSTING".equals(s.sourceType()) && !s.missingTerms().isEmpty())
            .limit(2)
            .toList();
        if (!topJobSources.isEmpty() && !groundedRecommendations.isEmpty() && finalScore < 94.0) {
            AtsRagSourceDto topJob = topJobSources.get(0);
            String topMissing = String.join(", ", topJob.missingTerms().stream().limit(4).toList());
            deficits.add(new AtsDeficitDto(
                "keywords",
                "Role-Grounded Stack Alignment",
                "Missing stack keywords required by matching campus role \"" + topJob.title() + "\": " + topMissing + ".",
                "Incorporate verified projects or bullet points demonstrating " + topMissing + " to raise shortlist match for " + topJob.title() + ".",
                0.0,
                "Role Match"
            ));
        }

        List<String> topFixes = deficits.stream()
            .sorted((a, b) -> Double.compare(b.pointsDeducted(), a.pointsDeducted()))
            .map(AtsDeficitDto::suggestion)
            .distinct()
            .limit(4)
            .toList();

        RagSynthesisResult ragSynthesis = synthesizeRagAudit(finalScore, eligible, normalized, ragSources, topFixes);
        if (ragSynthesis.priorityFixes() != null && !ragSynthesis.priorityFixes().isEmpty()) {
            topFixes = ragSynthesis.priorityFixes();
        }
        String enrichedVerdict = (ragSynthesis.summary() != null && !ragSynthesis.summary().isBlank())
            ? ragSynthesis.summary()
            : verdict;
        String preview = normalized.length() > 380 ? normalized.substring(0, 380) + "..." : normalized;

        return new AtsReportDto(
            finalScore,
            grade,
            deficits.size(),
            pointsDeducted,
            eligible,
            PASSING_ATS_THRESHOLD,
            enrichedVerdict,
            topFixes,
            categories,
            deficits,
            matchedKeywords.stream().distinct().toList(),
            groundedRecommendations,
            detectedSections,
            filename,
            wordCount,
            Instant.now(),
            preview,
            ragSynthesis.engine(),
            ragSynthesis.summary(),
            ragSources
        );
    }

    private List<AtsRagSourceDto> retrieveRagSources(
        String lowerResume,
        List<Skill> catalogSkills,
        List<String> matchedKeywords
    ) {
        List<RagCorpusDoc> docs = new ArrayList<>();
        List<JobPosting> published = jobPostingRepository.findByStatusOrderByPublishedAtDescCreatedAtDesc(PostingStatus.PUBLISHED);
        Map<Long, List<Skill>> skillsByPosting = new HashMap<>();
        if (!published.isEmpty()) {
            List<Long> ids = published.stream().map(JobPosting::getId).toList();
            for (PostingSkill ps : postingSkillRepository.findByPostingIdInWithSkill(ids)) {
                skillsByPosting.computeIfAbsent(ps.getPosting().getId(), k -> new ArrayList<>()).add(ps.getSkill());
            }
            for (JobPosting jp : published) {
                List<String> reqNames = skillsByPosting.getOrDefault(jp.getId(), List.of()).stream()
                    .map(Skill::getName)
                    .toList();
                String desc = jp.getDescription() != null ? jp.getDescription() : "";
                String excerpt = reqNames.isEmpty()
                    ? (desc.length() > 160 ? desc.substring(0, 157) + "..." : desc)
                    : "Requires " + String.join(", ", reqNames) + ". " + (desc.length() > 120 ? desc.substring(0, 117) + "..." : desc);
                docs.add(new RagCorpusDoc("JOB_POSTING", jp.getCompanyName() + " · " + jp.getTitle(), excerpt, reqNames, desc.toLowerCase(Locale.ROOT)));
            }
        }

        if (alumniInsightRepository != null) {
            List<CompanyAlumniInsight> alumni = alumniInsightRepository.findAll();
            for (CompanyAlumniInsight ins : alumni.stream().limit(8).toList()) {
                if (ins.getResumeTips() != null && !ins.getResumeTips().isBlank()) {
                    docs.add(new RagCorpusDoc(
                        "ALUMNI_TIP",
                        ins.getAuthorName() + " (" + ins.getCurrentRole() + ")",
                        ins.getResumeTips(),
                        List.of("Git", "Spring Boot", "MySQL", "React", "Docker"),
                        (ins.getResumeTips() + " " + ins.getRoundDetails()).toLowerCase(Locale.ROOT)
                    ));
                }
            }
        }

        // Skill Catalog category standards + Campus Engineering ATS Rubric chunks
        Map<String, List<String>> byCategory = new LinkedHashMap<>();
        for (Skill s : catalogSkills) {
            byCategory.computeIfAbsent(s.getCategory(), k -> new ArrayList<>()).add(s.getName());
        }
        for (var entry : byCategory.entrySet()) {
            docs.add(new RagCorpusDoc(
                "SKILL_STANDARD",
                "Catalog Standard · " + entry.getKey(),
                "Core verified skills indexed for this track: " + String.join(", ", entry.getValue()) + ".",
                entry.getValue(),
                entry.getKey().toLowerCase(Locale.ROOT)
            ));
        }

        docs.add(new RagCorpusDoc(
            "ATS_RUBRIC",
            "Campus Engineering ATS Quantification Rubric",
            "Top-tier shortlists require selectable plain-text sections (Education, Projects, Skills, Experience), strong action verbs (built, engineered, optimized), and measurable outcomes (%, ms, latency, scale).",
            List.of("Git", "Docker", "JUnit 5", "MySQL", "REST APIs"),
            "quantified impact metrics action verbs selectable text"
        ));

        Set<String> resumeTokens = tokenize(lowerResume);
        List<AtsRagSourceDto> scored = new ArrayList<>();
        for (RagCorpusDoc doc : docs) {
            List<String> docMatched = new ArrayList<>();
            List<String> docMissing = new ArrayList<>();
            for (String term : doc.keyTerms()) {
                boolean present = containsKeyword(lowerResume, term.toLowerCase(Locale.ROOT))
                    || matchedKeywords.stream().anyMatch(m -> m.equalsIgnoreCase(term));
                if (present) docMatched.add(term);
                else docMissing.add(term);
            }
            Set<String> docTokens = tokenize(doc.searchableLower() + " " + String.join(" ", doc.keyTerms()).toLowerCase(Locale.ROOT));
            long overlap = docTokens.stream().filter(resumeTokens::contains).count();
            int termPct = doc.keyTerms().isEmpty() ? 50 : (int) Math.round((docMatched.size() * 100.0) / doc.keyTerms().size());
            int tokenBoost = docTokens.isEmpty() ? 0 : (int) Math.min(35, Math.round((overlap * 100.0) / Math.max(4, docTokens.size())));
            int relevance = Math.max(25, Math.min(99, (int) Math.round(termPct * 0.65 + tokenBoost * 0.35 + (doc.sourceType().equals("JOB_POSTING") ? 12 : 0))));
            scored.add(new AtsRagSourceDto(doc.sourceType(), doc.title(), relevance, doc.excerpt(), docMatched, docMissing));
        }

        return scored.stream()
            .sorted((a, b) -> Integer.compare(b.relevancePercent(), a.relevancePercent()))
            .limit(5)
            .toList();
    }

    private List<String> buildGroundedRecommendations(
        List<AtsRagSourceDto> ragSources,
        List<String> matchedKeywords,
        List<String> fallbackRecommendations
    ) {
        LinkedHashSet<String> out = new LinkedHashSet<>();
        for (AtsRagSourceDto src : ragSources) {
            for (String miss : src.missingTerms()) {
                if (matchedKeywords.stream().noneMatch(m -> m.equalsIgnoreCase(miss))) {
                    out.add(miss);
                    if (out.size() >= 10) return List.copyOf(out);
                }
            }
        }
        for (String fb : fallbackRecommendations) {
            out.add(fb);
            if (out.size() >= 10) break;
        }
        return List.copyOf(out);
    }

    private RagSynthesisResult synthesizeRagAudit(
        double finalScore,
        boolean eligible,
        String resumeText,
        List<AtsRagSourceDto> sources,
        List<String> topFixes
    ) {
        if (!geminiApiKey.isBlank() && !sources.isEmpty()) {
            try {
                StringBuilder contextBlock = new StringBuilder();
                for (int i = 0; i < sources.size(); i++) {
                    AtsRagSourceDto s = sources.get(i);
                    contextBlock.append("[").append(i + 1).append("] (").append(s.sourceType()).append(") ")
                        .append(s.title()).append(" | Matched: ").append(String.join(", ", s.matchedTerms()))
                        .append(" | Missing: ").append(String.join(", ", s.missingTerms()))
                        .append(" | Excerpt: ").append(s.excerpt()).append("\n");
                }
                String resumeSnippet = resumeText.length() > 2600 ? resumeText.substring(0, 2600) : resumeText;
                String prompt = """
                    You are a strict RAG ATS resume evaluator. Inspect EVERY section of the resume (Contact, Summary, Education/CGPA, Experience, Projects & metrics, Skills, Certifications, Achievements, Formatting) strictly grounded in RETRIEVED_CONTEXT.
                    Respond ONLY in JSON with keys:
                    summary (2-3 crisp sentences evaluating full resume readiness %.1f%% against retrieved roles and alumni rubrics),
                    priorityFixes (array of 4 specific, actionable resume improvement instructions referencing exact missing keywords or weak sections found in the resume).
                    RETRIEVED_CONTEXT:
                    %s
                    FULL_RESUME_TEXT:
                    %s
                    """.formatted(finalScore, contextBlock, resumeSnippet);

                Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                    "generationConfig", Map.of("responseMimeType", "application/json", "temperature", 0.2)
                );
                String url = "https://generativelanguage.googleapis.com/v1beta/models/" + geminiModel + ":generateContent?key=" + geminiApiKey;
                HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(12))
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .build();
                HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                    JsonNode root = objectMapper.readTree(resp.body());
                    String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("").trim();
                    if (!text.isBlank()) {
                        JsonNode parsed = objectMapper.readTree(text);
                        String summary = parsed.path("summary").asText("").trim();
                        List<String> fixes = new ArrayList<>();
                        if (parsed.path("priorityFixes").isArray()) {
                            for (JsonNode fn : parsed.path("priorityFixes")) {
                                String f = fn.asText("").trim();
                                if (!f.isBlank()) fixes.add(f);
                            }
                        }
                        if (!summary.isBlank()) {
                            return new RagSynthesisResult(
                                "Strict Gemini RAG · Grounded Live Index",
                                summary,
                                fixes.isEmpty() ? topFixes : fixes.stream().limit(4).toList()
                            );
                        }
                    }
                }
            } catch (Exception ignored) {
                // Fall back to deterministic RAG synthesis strictly over retrieved chunks
            }
        }

        List<String> citedTitles = sources.stream().limit(3).map(AtsRagSourceDto::title).toList();
        List<String> missingFromSources = sources.stream()
            .flatMap(s -> s.missingTerms().stream())
            .distinct()
            .limit(4)
            .toList();
        String grounded = "ATS Score " + finalScore + "% — Grounded against " + sources.size() + " live campus benchmarks ("
            + String.join(", ", citedTitles) + "). "
            + (eligible
                ? "Company applications are unlocked (>80%); refine any remaining role keywords to maximize shortlists."
                : "Retrieved job postings prioritize adding " + (missingFromSources.isEmpty() ? "quantified project metrics" : String.join(", ", missingFromSources))
                  + (topFixes.isEmpty() ? "." : " — top action: " + topFixes.get(0)));
        return new RagSynthesisResult("Strict Retrieval-Augmented Generation · Live DB Index", grounded, topFixes);
    }

    private static Set<String> tokenize(String lowerText) {
        if (lowerText == null || lowerText.isBlank()) return Set.of();
        Set<String> tokens = new HashSet<>();
        for (String part : lowerText.split("[^a-z0-9+#.]+")) {
            if (part.length() >= 2) tokens.add(part);
        }
        return tokens;
    }

    private record RagCorpusDoc(String sourceType, String title, String excerpt, List<String> keyTerms, String searchableLower) {}
    private record RagSynthesisResult(String engine, String summary, List<String> priorityFixes) {}

    private Set<String> collectTargetKeywords(List<Skill> catalogSkills) {
        Set<String> target = new LinkedHashSet<>();
        List<JobPosting> published = jobPostingRepository.findByStatusOrderByPublishedAtDescCreatedAtDesc(PostingStatus.PUBLISHED);
        if (!published.isEmpty()) {
            List<Long> ids = published.stream().map(JobPosting::getId).toList();
            for (PostingSkill ps : postingSkillRepository.findByPostingIdInWithSkill(ids)) {
                target.add(ps.getSkill().getName().toLowerCase(Locale.ROOT));
            }
        }
        if (target.isEmpty()) {
            for (Skill s : catalogSkills) {
                target.add(s.getName().toLowerCase(Locale.ROOT));
            }
        }
        return target;
    }

    private static AtsCategoryScoreDto category(String key, String label, double score, double maxScore, int deductions) {
        double clamped = roundOneDecimal(Math.max(0.0, Math.min(maxScore, score)));
        double ratio = clamped / maxScore;
        String status = ratio >= 0.80 ? "GOOD" : (ratio >= 0.55 ? "WARN" : "CRITICAL");
        return new AtsCategoryScoreDto(key, label, clamped, maxScore, deductions, status);
    }

    private static String computeGrade(double score) {
        if (score >= 92.0) return "A+";
        if (score >= 85.0) return "A";
        if (score > 80.0) return "B+";
        if (score >= 70.0) return "B";
        if (score >= 55.0) return "C";
        return "D";
    }

    private static double roundOneDecimal(double val) {
        return Math.round(val * 10.0) / 10.0;
    }

    private static boolean containsAny(String lower, String... terms) {
        for (String term : terms) {
            if (containsKeyword(lower, term)) {
                return true;
            }
        }
        return false;
    }

    private static boolean containsKeyword(String lowerText, String term) {
        if (term == null || term.isBlank() || lowerText.isBlank()) {
            return false;
        }
        String t = term.toLowerCase(Locale.ROOT).trim();
        if (t.length() <= 3 && t.chars().allMatch(Character::isLetter)) {
            return Pattern.compile("\\b" + Pattern.quote(t) + "\\b").matcher(lowerText).find();
        }
        return lowerText.contains(t);
    }

    private static String capitalizeWords(String input) {
        String[] parts = input.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            if (p.isEmpty()) continue;
            if (!sb.isEmpty()) sb.append(' ');
            sb.append(Character.toUpperCase(p.charAt(0))).append(p.substring(1));
        }
        return sb.toString();
    }

    String extractText(byte[] data, String filename, String contentType) {
        if (data == null || data.length == 0) {
            return "";
        }
        String lowerName = filename != null ? filename.toLowerCase(Locale.ROOT) : "";
        String lowerType = contentType != null ? contentType.toLowerCase(Locale.ROOT) : "";

        if (lowerName.endsWith(".pdf") || lowerType.contains("pdf")) {
            try (PDDocument doc = Loader.loadPDF(data)) {
                PDFTextStripper stripper = new PDFTextStripper();
                return stripper.getText(doc);
            } catch (IOException ex) {
                // Fallback for plain-text disguised files in lightweight clients
                return new String(data, StandardCharsets.UTF_8);
            }
        }

        if (lowerName.endsWith(".docx") || lowerType.contains("wordprocessingml")) {
            try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(data))) {
                StringBuilder sb = new StringBuilder();
                ZipEntry entry;
                while ((entry = zis.getNextEntry()) != null) {
                    String entryName = entry.getName();
                    if (entryName.startsWith("word/") && entryName.endsWith(".xml")) {
                        String xml = new String(zis.readAllBytes(), StandardCharsets.UTF_8);
                        String text = xml
                            .replaceAll("</w:p>", "\n")
                            .replaceAll("<w:tab[^>]*/>", " ")
                            .replaceAll("<[^>]+>", " ")
                            .replaceAll("&amp;", "&")
                            .replaceAll("&lt;", "<")
                            .replaceAll("&gt;", ">");
                        sb.append(text).append('\n');
                    }
                }
                if (!sb.isEmpty()) {
                    return sb.toString();
                }
            } catch (IOException ignored) {
                // Fall through to UTF-8 decode
            }
        }

        return new String(data, StandardCharsets.UTF_8).replaceAll("[^\\x20-\\x7E\\n\\r\\t]", " ");
    }
}
