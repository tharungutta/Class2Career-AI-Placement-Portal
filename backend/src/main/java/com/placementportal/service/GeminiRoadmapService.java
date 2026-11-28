package com.placementportal.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.placementportal.dto.AiPrepDayPlanDto;
import com.placementportal.dto.AiPrepRoadmapDto;
import com.placementportal.dto.AiPrepSkillDto;
import com.placementportal.entity.JobPosting;
import com.placementportal.entity.PostingSkill;
import com.placementportal.entity.Skill;
import com.placementportal.enums.PostingStatus;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.JobPostingRepository;
import com.placementportal.repository.PostingSkillRepository;
import com.placementportal.repository.SkillRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class GeminiRoadmapService {

    private static final Logger log = LoggerFactory.getLogger(GeminiRoadmapService.class);
    private static final int SHORT_DEADLINE_THRESHOLD_DAYS = 7;

    private static final Map<String, List<String>> CONCEPT_DEEP_DIVE = Map.ofEntries(
        Map.entry("java", List.of("Java 17 Records, Sealed Classes & Streams", "Collections, equals/hashCode & Concurrency", "Exception Handling & JVM Memory Basics", "Timed Coding & Debugging Drills")),
        Map.entry("spring boot", List.of("Spring IoC, REST Controllers & Bean Validation", "Spring Data JPA Services & @Transactional", "Spring Security Filters, JWT & Global Error Handling", "Integration Testing with MockMvc")),
        Map.entry("mysql", List.of("Normalized Schema Design & Foreign Key Constraints", "JOIN Patterns, Aggregations & Transactions", "B-Tree Indexing & EXPLAIN Query Tuning", "Writing Bug-Free Analytical Queries")),
        Map.entry("git", List.of("Feature Branching, Atomic Commits & Stashing", "Rebasing Cleanly & Resolving Merge Conflicts", "Pull Request Hygiene & Git Bisect")),
        Map.entry("react", List.of("Component Composition, Props & Controlled Inputs", "Hooks (useEffect, useMemo) & Async State", "Accessible UI Patterns & Keyboard Navigation", "Performance & Error Boundary Handling")),
        Map.entry("typescript", List.of("Interfaces, Unions & Strict Null Narrowing", "Generic API Clients & Utility Types (Pick, Partial)", "Typed Form State & Compiler Safety")),
        Map.entry("rest apis", List.of("HTTP Verbs, Idempotency & Status Codes (201/403/409)", "DTO Validation Contracts & Pagination", "Stateless Auth & Clean Error Envelopes")),
        Map.entry("docker", List.of("Multi-Stage Dockerfiles & Layer Caching", "Docker Compose Services & Healthchecks", "Non-Root Containers & Volume Persistence")),
        Map.entry("python", List.of("Comprehensions, Dicts/Sets Complexity & Context Managers", "File/CSV/JSON Pipelines & ETL Data Validation", "Generators, Modules & Clean Testing")),
        Map.entry("hibernate & jpa", List.of("Entity Lifecycle & Lazy vs JOIN FETCH", "Eliminating N+1 Query Patterns", "Flyway Schema Validation & Optimistic Locking")),
        Map.entry("junit 5", List.of("Jupiter Assertions, assertThrows & Lifecycle", "Mockito Isolated Unit Tests", "End-to-End MockMvc Controller Tests")),
        Map.entry("tailwind css", List.of("Mobile-First Grid/Flex Responsive Layouts", "Semantic Design Tokens & Accessible Focus Rings", "Clean Component Composition Without Bloat")),
        Map.entry("sql optimization", List.of("Reading MySQL EXPLAIN Plans (ref vs ALL)", "Composite Leftmost Prefix & Covering Indexes", "Eliminating N+1 & Deep OFFSET Bottlenecks")),
        Map.entry("flyway", List.of("Versioned SQL Migrations (V1..Vn) & Checksums", "Zero-Downtime Backward-Compatible Schema Edits")),
        Map.entry("microservices", List.of("Service Boundaries, Idempotent APIs & Retries", "Circuit Breakers, Health Probes & Observability"))
    );

    private static final List<String> EXTRA_JD_TECH_TERMS = List.of(
        "Flyway", "Microservices", "ETL", "Settlement", "Reconciliation",
        "Integration Suites", "Schema Migrations", "Merchant Dashboards"
    );

    private final JobPostingRepository jobPostingRepository;
    private final PostingSkillRepository postingSkillRepository;
    private final SkillRepository skillRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String geminiApiKey;
    private final String geminiModel;

    public GeminiRoadmapService(
        JobPostingRepository jobPostingRepository,
        PostingSkillRepository postingSkillRepository,
        SkillRepository skillRepository,
        ObjectMapper objectMapper,
        @Value("${app.gemini.api-key:}") String geminiApiKey,
        @Value("${app.gemini.model:gemini-2.0-flash}") String geminiModel
    ) {
        this.jobPostingRepository = jobPostingRepository;
        this.postingSkillRepository = postingSkillRepository;
        this.skillRepository = skillRepository;
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey != null ? geminiApiKey.trim() : "";
        this.geminiModel = (geminiModel != null && !geminiModel.isBlank()) ? geminiModel.trim() : "gemini-2.0-flash";
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    }

    @Transactional(readOnly = true)
    public AiPrepRoadmapDto buildDeadlineRoadmap(Long postingId, Integer customDays) {
        JobPosting posting = jobPostingRepository.findById(postingId)
            .orElseThrow(() -> new ResourceNotFoundException("Job posting not found"));

        if (posting.getStatus() != PostingStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Job posting not found");
        }

        List<Skill> linkedSkills = postingSkillRepository.findByPostingIdWithSkill(postingId)
            .stream()
            .map(PostingSkill::getSkill)
            .toList();
        List<Skill> allCatalog = skillRepository.findAllByOrderByCategoryAscNameAsc();

        LocalDate deadline = PostingService.effectiveDeadline(posting);
        int daysRemaining = (customDays != null && customDays > 0)
            ? Math.min(60, customDays)
            : PostingService.computeDaysRemaining(deadline);
        boolean shortDeadline = daysRemaining <= SHORT_DEADLINE_THRESHOLD_DAYS;

        List<JdSkillCandidate> jdCandidates = extractSkillsStrictlyFromJd(posting, linkedSkills, allCatalog);

        if (!geminiApiKey.isEmpty()) {
            try {
                AiPrepRoadmapDto liveResult = callGeminiApi(
                    posting, deadline, daysRemaining, shortDeadline, jdCandidates
                );
                if (liveResult != null && !liveResult.dailySchedule().isEmpty()) {
                    return liveResult;
                }
            } catch (Exception ex) {
                log.warn("Gemini API call failed for posting {}, falling back to JD engine: {}", postingId, ex.getMessage());
            }
        }

        return buildDeterministicJdRoadmap(
            posting, deadline, daysRemaining, shortDeadline, jdCandidates
        );
    }

    private AiPrepRoadmapDto callGeminiApi(
        JobPosting posting,
        LocalDate deadline,
        int daysRemaining,
        boolean shortDeadline,
        List<JdSkillCandidate> jdCandidates
    ) throws Exception {
        String skillListText = jdCandidates.stream()
            .map(c -> c.name() + " (" + c.category() + ")")
            .reduce((a, b) -> a + ", " + b)
            .orElse("Role-specific software fundamentals");

        String modeInstruction = shortDeadline
            ? "SHORT DEADLINE (" + daysRemaining + " days left <= 7): Focus STRICTLY on ONLY the highest-impact essential topics and practical interview readiness required by the job description. Omit non-essential breadth. Create 1 focused day entry per day from Day 1 to Day " + daysRemaining + "."
            : "LONG DEADLINE (" + daysRemaining + " days left > 7): Provide an IN-DEPTH day-by-day preparation timetable covering deep conceptual mastery, practical hands-on builds, edge cases, optimization, and mock interview practice grouped across days up to Day " + daysRemaining + ".";

        String prompt = """
            You are an expert technical placement mentor for Class to Career.
            Build a structured preparation roadmap strictly for this job posting:
            Company: %s
            Role: %s (%s)
            Application Deadline: %s (%d days remaining)
            Job Description:
            %s
            JD-matched skills: %s

            STRICT RULES:
            1. Only include skills in "jdSkills" that are explicitly present in or directly implied by the Job Description and listed role skills above. Do NOT invent unrelated technologies.
            2. %s
            3. Output ONLY valid JSON matching this schema:
            {
              "strategyTitle": "short title summarizing plan urgency",
              "timelineSubtitle": "2-sentence overview tied directly to deadline & JD",
              "jdSkills": [
                {
                  "name": "skill name from JD",
                  "category": "category",
                  "priority": "Essential" | "Core" | "Supporting",
                  "rationale": "why this skill matters for THIS job description",
                  "keyConcepts": ["concept 1", "concept 2", "concept 3"]
                }
              ],
              "dailySchedule": [
                {
                  "dayLabel": "Day 1" or "Days 1-3",
                  "title": "concrete focus title",
                  "intensity": "High-Yield Sprint" | "Deep Concept Study" | "Hands-On Build" | "Final Polish",
                  "focusSummary": "1-2 sentences grounded in JD requirements",
                  "topics": ["topic 1", "topic 2"],
                  "practiceTask": "specific hands-on task anchored to this JD",
                  "studyHours": 3
                }
              ]
            }
            """.formatted(
            posting.getCompanyName(),
            posting.getTitle(),
            posting.getPostingType().name(),
            deadline,
            daysRemaining,
            posting.getDescription(),
            skillListText,
            modeInstruction
        );

        Map<String, Object> body = Map.of(
            "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
            "generationConfig", Map.of(
                "temperature", 0.3,
                "responseMimeType", "application/json"
            )
        );

        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
            + geminiModel + ":generateContent?key=" + geminiApiKey;

        HttpRequest req = HttpRequest.newBuilder()
            .uri(URI.create(url))
            .timeout(Duration.ofSeconds(20))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
            .build();

        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new IllegalStateException("Gemini HTTP " + resp.statusCode());
        }

        JsonNode root = objectMapper.readTree(resp.body());
        String rawText = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
        if (rawText.isBlank()) {
            return null;
        }
        String cleanedJson = stripCodeFences(rawText);
        JsonNode parsed = objectMapper.readTree(cleanedJson);

        List<AiPrepSkillDto> jdSkills = new ArrayList<>();
        for (JsonNode n : parsed.path("jdSkills")) {
            List<String> concepts = new ArrayList<>();
            for (JsonNode c : n.path("keyConcepts")) {
                if (!c.asText("").isBlank()) concepts.add(c.asText());
            }
            jdSkills.add(new AiPrepSkillDto(
                n.path("name").asText("JD Skill"),
                n.path("category").asText("Role Requirement"),
                n.path("priority").asText(shortDeadline ? "Essential" : "Core"),
                n.path("rationale").asText("Extracted from job description."),
                concepts
            ));
        }

        List<AiPrepDayPlanDto> days = new ArrayList<>();
        for (JsonNode d : parsed.path("dailySchedule")) {
            List<String> topics = new ArrayList<>();
            for (JsonNode t : d.path("topics")) {
                if (!t.asText("").isBlank()) topics.add(t.asText());
            }
            days.add(new AiPrepDayPlanDto(
                d.path("dayLabel").asText("Day"),
                d.path("title").asText("Focused Preparation"),
                d.path("intensity").asText(shortDeadline ? "High-Yield Sprint" : "Deep Concept Study"),
                d.path("focusSummary").asText(""),
                topics,
                d.path("practiceTask").asText("Complete timed practice exercise."),
                Math.max(1, d.path("studyHours").asInt(shortDeadline ? 4 : 2))
            ));
        }

        return new AiPrepRoadmapDto(
            posting.getId(),
            posting.getTitle(),
            posting.getCompanyName(),
            posting.getDescription(),
            deadline,
            daysRemaining,
            shortDeadline ? "SHORT_SPRINT" : "DEEP_MASTERY",
            parsed.path("strategyTitle").asText(defaultStrategyTitle(daysRemaining, shortDeadline)),
            parsed.path("timelineSubtitle").asText(defaultSubtitle(posting, daysRemaining, shortDeadline)),
            "Gemini AI (" + geminiModel + ")",
            jdSkills,
            days
        );
    }

    private AiPrepRoadmapDto buildDeterministicJdRoadmap(
        JobPosting posting,
        LocalDate deadline,
        int daysRemaining,
        boolean shortDeadline,
        List<JdSkillCandidate> candidates
    ) {
        List<AiPrepSkillDto> jdSkills = new ArrayList<>();
        for (int i = 0; i < candidates.size(); i++) {
            JdSkillCandidate cand = candidates.get(i);
            List<String> allConcepts = CONCEPT_DEEP_DIVE.getOrDefault(
                cand.name().toLowerCase(Locale.ROOT),
                List.of(
                    cand.name() + " Core Architecture & Patterns",
                    "Applying " + cand.name() + " to " + posting.getTitle(),
                    "Common Edge Cases & Debugging Drills"
                )
            );
            List<String> scopedConcepts = shortDeadline
                ? allConcepts.stream().limit(2).toList()
                : allConcepts;
            String priority = cand.explicitInDescription()
                ? (i < 3 ? "Essential" : "Core")
                : (shortDeadline ? "Essential" : "Supporting");
            String rationale = cand.explicitInDescription()
                ? "Explicitly required in the job description for " + posting.getTitle() + "."
                : "Listed as a core role competency for " + posting.getCompanyName() + ".";
            jdSkills.add(new AiPrepSkillDto(cand.name(), cand.category(), priority, rationale, scopedConcepts));
        }

        // In short-deadline sprint mode, narrow skill focus to only essential high-impact skills (<= 4)
        List<AiPrepSkillDto> activeScheduleSkills = shortDeadline && jdSkills.size() > 4
            ? jdSkills.subList(0, 4)
            : jdSkills;

        List<AiPrepDayPlanDto> schedule = shortDeadline
            ? buildShortSprintSchedule(posting, activeScheduleSkills, daysRemaining)
            : buildDetailedLongSchedule(posting, activeScheduleSkills, daysRemaining);

        return new AiPrepRoadmapDto(
            posting.getId(),
            posting.getTitle(),
            posting.getCompanyName(),
            posting.getDescription(),
            deadline,
            daysRemaining,
            shortDeadline ? "SHORT_SPRINT" : "DEEP_MASTERY",
            defaultStrategyTitle(daysRemaining, shortDeadline),
            defaultSubtitle(posting, daysRemaining, shortDeadline),
            "Gemini Prep Planner (JD Deadline Engine)",
            jdSkills,
            schedule
        );
    }

    private List<AiPrepDayPlanDto> buildShortSprintSchedule(
        JobPosting posting,
        List<AiPrepSkillDto> essentialSkills,
        int daysRemaining
    ) {
        int days = Math.max(1, Math.min(7, daysRemaining));
        List<AiPrepDayPlanDto> list = new ArrayList<>();
        for (int day = 1; day <= days; day++) {
            if (day == days && days >= 2) {
                list.add(new AiPrepDayPlanDto(
                    "Day " + day,
                    "Rapid JD Mock & High-Yield Revision",
                    "High-Yield Sprint",
                    "Consolidate only the essential concepts mentioned in " + posting.getCompanyName() + "'s description before submission.",
                    essentialSkills.stream().map(s -> s.name() + ": " + s.keyConcepts().get(0)).toList(),
                    "Run a 45-minute timed mock drill walking through " + posting.getTitle() + " responsibilities from the JD.",
                    4
                ));
            } else {
                AiPrepSkillDto skill = essentialSkills.get((day - 1) % essentialSkills.size());
                list.add(new AiPrepDayPlanDto(
                    "Day " + day,
                    "Essential Focus: " + skill.name(),
                    "High-Yield Sprint",
                    "Short deadline priority — target only the critical " + skill.name() + " concepts needed for " + posting.getTitle() + ".",
                    skill.keyConcepts(),
                    "Build or debug one minimal runnable snippet demonstrating " + skill.name() + " cleanly.",
                    4
                ));
            }
        }
        return list;
    }

    private List<AiPrepDayPlanDto> buildDetailedLongSchedule(
        JobPosting posting,
        List<AiPrepSkillDto> jdSkills,
        int daysRemaining
    ) {
        List<AiPrepDayPlanDto> list = new ArrayList<>();
        int skillCount = Math.max(1, jdSkills.size());
        int prepDaysForSkills = Math.max(skillCount, daysRemaining - 3);
        double daysPerSkill = (double) prepDaysForSkills / skillCount;

        int currentDay = 1;
        for (int i = 0; i < jdSkills.size(); i++) {
            AiPrepSkillDto skill = jdSkills.get(i);
            int span = Math.max(2, (int) Math.round(daysPerSkill));
            int endDay = Math.min(daysRemaining - 2, currentDay + span - 1);
            if (endDay < currentDay) {
                endDay = Math.min(daysRemaining, currentDay + 1);
            }
            String dayLabel = currentDay == endDay ? "Day " + currentDay : "Days " + currentDay + "–" + endDay;
            list.add(new AiPrepDayPlanDto(
                dayLabel,
                skill.name() + " Deep Concept & Practical Mastery",
                "Deep Concept Study",
                "Detailed multi-day coverage of " + skill.name() + " concepts directly tailored to " + posting.getTitle() + ".",
                skill.keyConcepts(),
                "Implement a portfolio-ready module showcasing " + skill.name() + " plus unit tests and failure-case handling.",
                3
            ));
            currentDay = endDay + 1;
            if (currentDay >= daysRemaining - 1) {
                break;
            }
        }

        if (currentDay <= daysRemaining) {
            int remainingStart = currentDay;
            String integrationLabel = remainingStart >= daysRemaining - 1
                ? "Day " + remainingStart
                : "Days " + remainingStart + "–" + (daysRemaining - 1);
            if (remainingStart < daysRemaining) {
                list.add(new AiPrepDayPlanDto(
                    integrationLabel,
                    "End-to-End Integration & System Scenarios",
                    "Hands-On Build",
                    "Combine all JD skills together cleanly to mirror real " + posting.getCompanyName() + " engineering workflows.",
                    jdSkills.stream().map(s -> "Integrating " + s.name() + " with core JD workflow").toList(),
                    "Review architecture trade-offs and run an end-to-end integration test covering core JD deliverables.",
                    3
                ));
            }
            list.add(new AiPrepDayPlanDto(
                "Day " + daysRemaining,
                "Full Mock Interview & Final Polish",
                "Final Polish",
                "Full rehearsal of JD concepts, past project walkthroughs, and complexity/edge-case explanations.",
                List.of("Whiteboard explanation of JD architecture", "Timed problem-solving warm-up", "Resume-to-JD alignment review"),
                "Practice explaining each skill in this JD clearly in under 3 minutes with metrics.",
                2
            ));
        }

        return list;
    }

    List<JdSkillCandidate> extractSkillsStrictlyFromJd(
        JobPosting posting,
        List<Skill> linkedSkills,
        List<Skill> catalog
    ) {
        String jdCombined = (posting.getTitle() + "\n" + posting.getDescription()).toLowerCase(Locale.ROOT);
        Map<String, JdSkillCandidate> ordered = new LinkedHashMap<>();

        // 1. Skills explicitly mentioned in the JD text from catalog
        for (Skill skill : catalog) {
            if (containsTerm(jdCombined, skill.getName())) {
                ordered.putIfAbsent(
                    skill.getName().toLowerCase(Locale.ROOT),
                    new JdSkillCandidate(skill.getName(), skill.getCategory(), true)
                );
            }
        }

        // 2. Posting's required catalog skills explicitly paired with this role
        for (Skill skill : linkedSkills) {
            boolean explicit = containsTerm(jdCombined, skill.getName());
            ordered.putIfAbsent(
                skill.getName().toLowerCase(Locale.ROOT),
                new JdSkillCandidate(skill.getName(), skill.getCategory(), explicit)
            );
        }

        // 3. Domain terms appearing inside the job description itself (e.g., Flyway, Microservices, ETL)
        for (String extra : EXTRA_JD_TECH_TERMS) {
            if (containsTerm(jdCombined, extra)) {
                ordered.putIfAbsent(
                    extra.toLowerCase(Locale.ROOT),
                    new JdSkillCandidate(extra, "Job Description Focus", true)
                );
            }
        }

        if (ordered.isEmpty()) {
            ordered.put("role fundamentals", new JdSkillCandidate("Role Engineering Fundamentals", "JD Core", true));
        }
        return new ArrayList<>(ordered.values());
    }

    private static boolean containsTerm(String text, String term) {
        if (term == null || term.isBlank()) return false;
        String lower = term.toLowerCase(Locale.ROOT).trim();
        if (lower.length() <= 3 && lower.chars().allMatch(Character::isLetter)) {
            return Pattern.compile("\\b" + Pattern.quote(lower) + "\\b").matcher(text).find();
        }
        return text.contains(lower);
    }

    private static String stripCodeFences(String text) {
        String trimmed = text.trim();
        if (trimmed.startsWith("```")) {
            trimmed = trimmed.replaceAll("^```(?:json)?\\s*", "").replaceAll("\\s*```$", "");
        }
        return trimmed.trim();
    }

    private static String defaultStrategyTitle(int daysRemaining, boolean shortDeadline) {
        return shortDeadline
            ? "Essential Crash Preparation (" + daysRemaining + " Days Until Deadline)"
            : "In-Depth Day-Wise Mastery Plan (" + daysRemaining + " Days Until Deadline)";
    }

    private static String defaultSubtitle(JobPosting posting, int daysRemaining, boolean shortDeadline) {
        return shortDeadline
            ? "Short deadline detected (" + daysRemaining + " days left): trimmed exclusively to the highest-priority essential topics from " + posting.getCompanyName() + "'s job description."
            : "Extended timeline (" + daysRemaining + " days available): structured day-by-day conceptual deep dive covering every skill mentioned in " + posting.getTitle() + "'s description.";
    }

    record JdSkillCandidate(String name, String category, boolean explicitInDescription) {}
}
