package com.placementportal.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.placementportal.dto.*;
import com.placementportal.entity.*;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.*;
import com.placementportal.service.SkillQuestionBank.KeyedQuestion;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class SkillAssessmentService {

    public static final int TOTAL_QUESTIONS = 20;
    public static final int PASS_PERCENTAGE = 75;
    public static final int PASSING_SCORE = 15;

    private record ServedQuestionRecord(
        String key,
        String prompt,
        List<String> options,
        int correctIndex,
        String topic,
        String explanation
    ) {}

    private final SkillRepository skillRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final SkillTestAttemptRepository attemptRepository;
    private final SkillQuizSessionRepository sessionRepository;
    private final LearningResourceRepository learningResourceRepository;
    private final UserRepository userRepository;
    private final StudentService studentService;
    private final ObjectMapper objectMapper;
    private final long cooldownSeconds;
    private final SecureRandom secureRandom = new SecureRandom();

    public SkillAssessmentService(
        SkillRepository skillRepository,
        StudentProfileRepository studentProfileRepository,
        StudentSkillRepository studentSkillRepository,
        SkillTestAttemptRepository attemptRepository,
        SkillQuizSessionRepository sessionRepository,
        LearningResourceRepository learningResourceRepository,
        UserRepository userRepository,
        StudentService studentService,
        ObjectMapper objectMapper,
        @Value("${app.quiz.cooldown-seconds:15}") long cooldownSeconds
    ) {
        this.skillRepository = skillRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.attemptRepository = attemptRepository;
        this.sessionRepository = sessionRepository;
        this.learningResourceRepository = learningResourceRepository;
        this.userRepository = userRepository;
        this.studentService = studentService;
        this.objectMapper = objectMapper;
        this.cooldownSeconds = Math.max(0L, cooldownSeconds);
    }

    @Transactional
    public SkillQuizDto getQuizForSkill(Long userId, Long skillId) {
        Skill skill = skillRepository.findById(skillId)
            .orElseThrow(() -> new ResourceNotFoundException("Skill not found"));
        User student = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student account not found"));
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        List<SkillTestAttempt> priorAttempts = attemptRepository.findByStudentIdAndSkillIdOrderByAttemptedAtDesc(userId, skillId);
        Set<String> previousAttemptKeys = priorAttempts.isEmpty()
            ? Set.of()
            : new HashSet<>(parseStringList(priorAttempts.get(0).getServedQuestionKeys()));
        Set<String> allSeenKeys = new HashSet<>();
        for (SkillTestAttempt a : priorAttempts) {
            allSeenKeys.addAll(parseStringList(a.getServedQuestionKeys()));
        }

        long seed = secureRandom.nextLong() ^ (userId * 0x9E3779B97F4A7C15L) ^ (skillId * 0xBF58476D1CE4E5B9L) ^ (priorAttempts.size() + 1L);
        Random studentRng = new Random(seed);

        List<KeyedQuestion> selected = SkillQuestionBank.selectQuestionsForStudent(
            skill.getName(),
            previousAttemptKeys,
            allSeenKeys,
            TOTAL_QUESTIONS,
            studentRng
        );

        List<ServedQuestionRecord> records = new ArrayList<>(selected.size());
        List<SkillQuizQuestionDto> questions = new ArrayList<>(selected.size());
        for (int i = 0; i < selected.size(); i++) {
            KeyedQuestion kq = selected.get(i);
            var def = kq.def();
            records.add(new ServedQuestionRecord(kq.key(), def.prompt(), def.options(), def.correctIndex(), def.topic(), def.explanation()));
            questions.add(new SkillQuizQuestionDto(i + 1, kq.key(), def.prompt(), def.options(), def.topic()));
        }

        String sessionToken = UUID.randomUUID().toString();
        SkillQuizSession session = new SkillQuizSession();
        session.setSessionToken(sessionToken);
        session.setStudent(student);
        session.setSkill(skill);
        session.setQuestionKeysJson(writeJson(records));
        session.setSubmitted(false);
        sessionRepository.save(session);

        boolean alreadyVerified = studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
            .stream()
            .anyMatch(ss -> ss.getSkill().getId().equals(skillId));
        Integer bestScore = attemptRepository.findTopByStudentIdAndSkillIdOrderByScoreDesc(userId, skillId)
            .map(SkillTestAttempt::getScore)
            .orElse(null);

        long cooldownRemaining = computeCooldownRemaining(priorAttempts);

        return new SkillQuizDto(
            skill.getId(),
            skill.getName(),
            skill.getCategory(),
            sessionToken,
            records.size(),
            PASSING_SCORE,
            PASS_PERCENTAGE,
            cooldownRemaining,
            alreadyVerified,
            bestScore,
            questions
        );
    }

    @Transactional
    public SkillQuizResultDto submitQuiz(Long userId, Long skillId, SubmitSkillQuizRequest request) {
        Skill skill = skillRepository.findById(skillId)
            .orElseThrow(() -> new ResourceNotFoundException("Skill not found"));
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student account not found"));
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        List<SkillTestAttempt> priorAttempts = attemptRepository.findByStudentIdAndSkillIdOrderByAttemptedAtDesc(userId, skillId);
        long cooldownRemaining = computeCooldownRemaining(priorAttempts);
        if (cooldownRemaining > 0) {
            throw new BadRequestException("Review cooldown active. Please study the missed concepts and wait " + cooldownRemaining + "s before submitting.");
        }

        SkillQuizSession session = resolveActiveSession(userId, skillId, request);
        List<ServedQuestionRecord> servedQuestions = readServedQuestions(session.getQuestionKeysJson());
        if (request == null || request.answers() == null || request.answers().size() != servedQuestions.size()) {
            throw new BadRequestException("Answer all " + servedQuestions.size() + " questions before submitting the assessment.");
        }

        int score = 0;
        Set<String> missedTopicSet = new LinkedHashSet<>();
        List<String> servedKeys = new ArrayList<>(servedQuestions.size());
        List<SkillQuizQuestionFeedbackDto> feedback = new ArrayList<>(servedQuestions.size());

        for (int i = 0; i < servedQuestions.size(); i++) {
            ServedQuestionRecord def = servedQuestions.get(i);
            servedKeys.add(def.key());
            Integer chosenObj = request.answers().get(i);
            int chosen = chosenObj != null ? chosenObj : -1;
            if (chosen < -1 || chosen >= def.options().size()) {
                throw new BadRequestException("Invalid option index submitted for Question " + (i + 1) + ".");
            }
            boolean answered = chosen >= 0;
            boolean correct = answered && chosen == def.correctIndex();
            if (correct) {
                score++;
            } else if (def.topic() != null && !def.topic().isBlank()) {
                missedTopicSet.add(def.topic().trim());
            }
            feedback.add(new SkillQuizQuestionFeedbackDto(
                i + 1,
                def.key(),
                def.topic(),
                def.prompt(),
                def.options(),
                chosen,
                def.correctIndex(),
                correct,
                def.explanation()
            ));
        }

        int totalCount = servedQuestions.size();
        int percentage = totalCount > 0 ? (int) Math.round((score * 100.0) / totalCount) : 0;
        boolean passed = percentage >= PASS_PERCENTAGE;

        session.setSubmitted(true);
        sessionRepository.save(session);

        List<String> missedTopics = List.copyOf(missedTopicSet);
        Instant nextCooldownUntil = (!passed && cooldownSeconds > 0)
            ? Instant.now().plusSeconds(cooldownSeconds)
            : null;

        SkillTestAttempt attempt = new SkillTestAttempt();
        attempt.setStudent(user);
        attempt.setSkill(skill);
        attempt.setScore(score);
        attempt.setTotalQuestions(totalCount);
        attempt.setPassed(passed);
        attempt.setServedQuestionKeys(writeJson(servedKeys));
        attempt.setMissedTopicsJson(writeJson(missedTopics));
        attempt.setCooldownUntil(nextCooldownUntil);
        String reason = request.autoSubmittedReason() != null && !request.autoSubmittedReason().isBlank()
            ? request.autoSubmittedReason().trim()
            : null;
        attempt.setAutoSubmittedReason(reason != null && reason.length() > 300 ? reason.substring(0, 297) + "..." : reason);
        var events = request.proctoringEvents() != null ? request.proctoringEvents() : List.<ProctoringEventDto>of();
        attempt.setProctoringEventsJson(writeJson(events));
        int violations = (int) events.stream()
            .filter(e -> e != null && e.eventType() != null && !"EXAM_STARTED".equalsIgnoreCase(e.eventType()))
            .count();
        if (reason != null && violations == 0) {
            violations = 1;
        }
        attempt.setViolationCount(violations);
        attemptRepository.save(attempt);

        boolean skillAdded = false;
        if (passed) {
            Optional<StudentSkill> existingOpt = studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
                .stream()
                .filter(ss -> ss.getSkill().getId().equals(skillId))
                .findFirst();
            if (existingOpt.isPresent()) {
                StudentSkill ss = existingOpt.get();
                ss.setVerified(true);
                ss.setLastQuizScore(score);
                studentSkillRepository.save(ss);
            } else {
                StudentSkill ss = new StudentSkill();
                ss.setStudentProfile(profile);
                ss.setSkill(skill);
                ss.setVerified(true);
                ss.setLastQuizScore(score);
                studentSkillRepository.save(ss);
                skillAdded = true;
            }
        }

        List<SkillLearningLinkDto> resources = toLearningLinkDtos(
            learningResourceRepository.findBySkillIdOrderByDisplayOrderAsc(skillId)
        );
        StudentProfileDto updatedProfile = studentService.getProfile(userId);

        long resultCooldownRemaining = nextCooldownUntil != null ? cooldownSeconds : 0L;
        String cleanReason = (request.autoSubmittedReason() != null && !request.autoSubmittedReason().isBlank())
            ? request.autoSubmittedReason().trim()
            : null;

        return new SkillQuizResultDto(
            skill.getId(),
            skill.getName(),
            score,
            totalCount,
            PASSING_SCORE,
            percentage,
            passed,
            skillAdded,
            resultCooldownRemaining,
            cleanReason,
            missedTopics,
            resources,
            updatedProfile,
            feedback
        );
    }

    @Transactional(readOnly = true)
    public List<SkillAttemptHistoryGroupDto> getSkillHistory(Long userId) {
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        List<SkillTestAttempt> allAttempts = attemptRepository.findByStudentIdOrderByAttemptedAtDesc(userId);
        if (allAttempts.isEmpty()) {
            return List.of();
        }

        Set<Long> verifiedSkillIds = studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
            .stream()
            .map(ss -> ss.getSkill().getId())
            .collect(Collectors.toSet());

        Map<Long, List<SkillTestAttempt>> grouped = new LinkedHashMap<>();
        for (SkillTestAttempt attempt : allAttempts) {
            grouped.computeIfAbsent(attempt.getSkill().getId(), k -> new ArrayList<>()).add(attempt);
        }

        List<Long> skillIds = new ArrayList<>(grouped.keySet());
        Map<Long, List<SkillLearningLinkDto>> resourcesBySkill = learningResourceRepository
            .findBySkillIdInOrderBySkillIdAscDisplayOrderAsc(skillIds)
            .stream()
            .collect(Collectors.groupingBy(
                lr -> lr.getSkill().getId(),
                Collectors.mapping(SkillAssessmentService::toLearningLinkDto, Collectors.toList())
            ));

        List<SkillAttemptHistoryGroupDto> result = new ArrayList<>(grouped.size());
        for (Map.Entry<Long, List<SkillTestAttempt>> entry : grouped.entrySet()) {
            Long skillId = entry.getKey();
            List<SkillTestAttempt> attempts = entry.getValue();
            Skill skill = attempts.get(0).getSkill();

            int bestScore = 0;
            int bestPct = 0;
            List<SkillAttemptRecordDto> records = new ArrayList<>(attempts.size());
            for (SkillTestAttempt a : attempts) {
                int pct = a.getTotalQuestions() > 0 ? (int) Math.round((a.getScore() * 100.0) / a.getTotalQuestions()) : 0;
                if (pct > bestPct) {
                    bestPct = pct;
                }
                if (a.getScore() > bestScore) {
                    bestScore = a.getScore();
                }
                records.add(new SkillAttemptRecordDto(
                    a.getId(),
                    a.getScore(),
                    a.getTotalQuestions(),
                    pct,
                    a.isPassed(),
                    parseStringList(a.getMissedTopicsJson()),
                    a.getAttemptedAt()
                ));
            }

            long remaining = computeCooldownRemaining(attempts);
            Instant cooldownUntil = remaining > 0 ? attempts.get(0).getCooldownUntil() : null;
            List<String> latestMissed = parseStringList(attempts.get(0).getMissedTopicsJson());

            result.add(new SkillAttemptHistoryGroupDto(
                skillId,
                skill.getName(),
                skill.getCategory(),
                verifiedSkillIds.contains(skillId),
                bestScore,
                bestPct,
                remaining,
                cooldownUntil,
                latestMissed,
                resourcesBySkill.getOrDefault(skillId, List.of()),
                records
            ));
        }
        return result;
    }

    private SkillQuizSession resolveActiveSession(Long userId, Long skillId, SubmitSkillQuizRequest request) {
        Optional<SkillQuizSession> found = Optional.empty();
        if (request != null && request.quizSessionToken() != null && !request.quizSessionToken().isBlank()) {
            found = sessionRepository.findBySessionTokenAndStudentIdAndSkillId(
                request.quizSessionToken().trim(), userId, skillId
            );
        }
        if (found.isEmpty()) {
            found = sessionRepository.findTopByStudentIdAndSkillIdAndSubmittedFalseOrderByCreatedAtDesc(userId, skillId);
        }
        SkillQuizSession session = found.orElseThrow(
            () -> new BadRequestException("Assessment session expired or missing. Reload the skill test to begin a fresh attempt.")
        );
        if (session.isSubmitted()) {
            throw new BadRequestException("This assessment session was already submitted. Request a new quiz for a retake.");
        }
        return session;
    }

    private long computeCooldownRemaining(List<SkillTestAttempt> priorAttempts) {
        if (priorAttempts.isEmpty() || cooldownSeconds <= 0) {
            return 0L;
        }
        SkillTestAttempt latest = priorAttempts.get(0);
        if (latest.isPassed() || latest.getCooldownUntil() == null) {
            return 0L;
        }
        long secs = Duration.between(Instant.now(), latest.getCooldownUntil()).getSeconds();
        return Math.max(0L, secs);
    }

    private List<String> parseStringList(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private List<ServedQuestionRecord> readServedQuestions(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            throw new BadRequestException("Corrupted quiz session data. Reload the test to start cleanly.");
        }
    }

    private String writeJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private static List<SkillLearningLinkDto> toLearningLinkDtos(List<LearningResource> resources) {
        return resources.stream().map(SkillAssessmentService::toLearningLinkDto).toList();
    }

    private static SkillLearningLinkDto toLearningLinkDto(LearningResource lr) {
        return new SkillLearningLinkDto(
            lr.getId(),
            lr.getTitle(),
            lr.getProvider(),
            lr.getResourceUrl(),
            lr.getResourceType().name(),
            lr.getPracticeTask(),
            lr.getEstimatedMinutes()
        );
    }
}
