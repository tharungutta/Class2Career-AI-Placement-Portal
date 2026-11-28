package com.placementportal;

import com.placementportal.entity.JobPosting;
import com.placementportal.entity.Skill;
import com.placementportal.entity.StudentProfile;
import com.placementportal.entity.User;
import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.PostingType;
import com.placementportal.enums.Role;
import com.placementportal.repository.JobPostingRepository;
import com.placementportal.repository.SkillRepository;
import com.placementportal.repository.StudentProfileRepository;
import com.placementportal.repository.UserRepository;
import com.placementportal.service.GeminiRoadmapService;
import com.placementportal.service.SkillAssessmentService;
import com.placementportal.service.SkillQuestionBank;
import com.placementportal.dto.SubmitSkillQuizRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class AtsAndSkillQuizTest {

    @Autowired
    private SkillRepository skillRepository;

    @Autowired
    private SkillAssessmentService skillAssessmentService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StudentProfileRepository studentProfileRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JobPostingRepository jobPostingRepository;

    @Autowired
    private GeminiRoadmapService geminiRoadmapService;

    @Test
    void everyCatalogSkillHasFortyValidUniqueMcqQuestions() {
        List<Skill> skills = skillRepository.findAllByOrderByCategoryAscNameAsc();
        assertThat(skills).hasSizeGreaterThanOrEqualTo(18);

        for (Skill skill : skills) {
            List<SkillQuestionBank.KeyedQuestion> defs = SkillQuestionBank.getKeyedPoolForSkill(skill.getName());
            assertThat(defs).as("Quiz pool for " + skill.getName()).hasSize(40);
            int[] counts = new int[4];
            Set<String> prompts = new HashSet<>();
            for (SkillQuestionBank.KeyedQuestion kq : defs) {
                var q = kq.def();
                assertThat(q.prompt()).isNotBlank();
                assertThat(prompts.add(q.prompt())).as("Unique prompt in " + skill.getName()).isTrue();
                assertThat(q.options()).hasSize(4);
                assertThat(q.correctIndex()).isBetween(0, 3);
                assertThat(q.topic()).isNotBlank();
                assertThat(q.explanation()).isNotBlank();
                counts[q.correctIndex()]++;
            }
            assertThat(counts[0]).as(skill.getName() + " A count").isEqualTo(10);
            assertThat(counts[1]).as(skill.getName() + " B count").isEqualTo(10);
            assertThat(counts[2]).as(skill.getName() + " C count").isEqualTo(10);
            assertThat(counts[3]).as(skill.getName() + " D count").isEqualTo(10);
        }
    }

    @Test
    @Transactional
    void quizRequires75PercentOf20UniqueNonRepeatingQuestionsPerStudentAndRetake() {
        User student1 = new User();
        student1.setEmail("quiz-student@test.edu");
        student1.setFullName("Quiz Tester 1");
        student1.setPasswordHash(passwordEncoder.encode("Pass12345"));
        student1.setRole(Role.STUDENT);
        student1 = userRepository.save(student1);

        StudentProfile profile1 = new StudentProfile();
        profile1.setUser(student1);
        studentProfileRepository.save(profile1);

        User student2 = new User();
        student2.setEmail("quiz-student2@test.edu");
        student2.setFullName("Quiz Tester 2");
        student2.setPasswordHash(passwordEncoder.encode("Pass12345"));
        student2.setRole(Role.STUDENT);
        student2 = userRepository.save(student2);

        StudentProfile profile2 = new StudentProfile();
        profile2.setUser(student2);
        studentProfileRepository.save(profile2);

        Skill python = skillRepository.findAllByOrderByCategoryAscNameAsc().stream()
            .filter(s -> s.getName().equalsIgnoreCase("Python"))
            .findFirst()
            .orElseThrow();

        Map<String, SkillQuestionBank.QuestionDef> poolByPrompt = new HashMap<>();
        for (var kq : SkillQuestionBank.getKeyedPoolForSkill("Python")) {
            poolByPrompt.put(kq.def().prompt(), kq.def());
        }

        // Student 1 Attempt 1 gets 20 questions
        var quiz1 = skillAssessmentService.getQuizForSkill(student1.getId(), python.getId());
        assertThat(quiz1.totalQuestions()).isEqualTo(20);
        assertThat(quiz1.passingPercentage()).isEqualTo(75);
        assertThat(quiz1.passingScore()).isEqualTo(15);
        assertThat(quiz1.questions()).hasSize(20);

        // Student 2 gets a distinct shuffled set/order compared to Student 1
        var otherStudentQuiz = skillAssessmentService.getQuizForSkill(student2.getId(), python.getId());
        List<String> keysStudent1 = quiz1.questions().stream().map(q -> q.questionKey()).toList();
        List<String> keysStudent2 = otherStudentQuiz.questions().stream().map(q -> q.questionKey()).toList();
        assertThat(keysStudent2).isNotEqualTo(keysStudent1);

        // Auto-submit with partial unanswered (-1) answers grades cleanly and records reason
        List<Integer> partialAnswers = new ArrayList<>();
        var q0 = otherStudentQuiz.questions().get(0);
        var orig0 = poolByPrompt.get(q0.prompt());
        partialAnswers.add(q0.options().indexOf(orig0.options().get(orig0.correctIndex())));
        for (int i = 1; i < otherStudentQuiz.questions().size(); i++) {
            partialAnswers.add(-1);
        }
        var autoRes = skillAssessmentService.submitQuiz(
            student2.getId(),
            python.getId(),
            new SubmitSkillQuizRequest(otherStudentQuiz.quizSessionToken(), partialAnswers, "Tab switch detected")
        );
        assertThat(autoRes.passed()).isFalse();
        assertThat(autoRes.score()).isEqualTo(1);
        assertThat(autoRes.percentage()).isEqualTo(5);
        assertThat(autoRes.autoSubmittedReason()).isEqualTo("Tab switch detected");
        assertThat(autoRes.feedback().get(1).selectedIndex()).isEqualTo(-1);

        // Submit 14/20 (70% < 75%) -> must fail and populate missedTopics + V2 resources
        List<Integer> fourteenRightAnswers = buildAnswers(quiz1, poolByPrompt, 14);
        var failed = skillAssessmentService.submitQuiz(
            student1.getId(),
            python.getId(),
            new SubmitSkillQuizRequest(quiz1.quizSessionToken(), fourteenRightAnswers)
        );
        assertThat(failed.passed()).isFalse();
        assertThat(failed.score()).isEqualTo(14);
        assertThat(failed.percentage()).isEqualTo(70);
        assertThat(failed.missedTopics()).isNotEmpty();
        assertThat(failed.recommendedResources()).isNotEmpty();
        assertThat(failed.updatedProfile().skills()).isEmpty();

        // Student 1 Retake gets 20 brand-new questions with zero overlap from Attempt 1
        var retakeQuiz = skillAssessmentService.getQuizForSkill(student1.getId(), python.getId());
        Set<String> firstKeysSet = new HashSet<>(keysStudent1);
        Set<String> retakeKeysSet = retakeQuiz.questions().stream().map(q -> q.questionKey()).collect(Collectors.toSet());
        assertThat(retakeKeysSet).hasSize(20);
        assertThat(retakeKeysSet).doesNotContainAnyElementsOf(firstKeysSet);

        // Submit 15/20 (exactly 75%) -> passes and adds Python skill!
        List<Integer> fifteenRightAnswers = buildAnswers(retakeQuiz, poolByPrompt, 15);
        var passed = skillAssessmentService.submitQuiz(
            student1.getId(),
            python.getId(),
            new SubmitSkillQuizRequest(retakeQuiz.quizSessionToken(), fifteenRightAnswers)
        );
        assertThat(passed.passed()).isTrue();
        assertThat(passed.score()).isEqualTo(15);
        assertThat(passed.percentage()).isEqualTo(75);
        assertThat(passed.skillAdded()).isTrue();
        assertThat(passed.updatedProfile().skills())
            .extracting(s -> s.name())
            .containsExactly("Python");

        // Skill history returns both attempts, best score, missed concepts, and V2 resources
        var history = skillAssessmentService.getSkillHistory(student1.getId());
        assertThat(history).hasSize(1);
        assertThat(history.get(0).verified()).isTrue();
        assertThat(history.get(0).bestScore()).isEqualTo(15);
        assertThat(history.get(0).bestPercentage()).isEqualTo(75);
        assertThat(history.get(0).attempts()).hasSize(2);
        assertThat(history.get(0).recommendedResources()).isNotEmpty();
    }

    private List<Integer> buildAnswers(
        com.placementportal.dto.SkillQuizDto quiz,
        Map<String, SkillQuestionBank.QuestionDef> poolByPrompt,
        int targetCorrectCount
    ) {
        List<Integer> answers = new ArrayList<>();
        for (int i = 0; i < quiz.questions().size(); i++) {
            var q = quiz.questions().get(i);
            var orig = poolByPrompt.get(q.prompt());
            String correctText = orig.options().get(orig.correctIndex());
            int correctIdxInShuffled = q.options().indexOf(correctText);
            if (i < targetCorrectCount) {
                answers.add(correctIdxInShuffled);
            } else {
                answers.add((correctIdxInShuffled + 1) % 4);
            }
        }
        return answers;
    }

    @Test
    @Transactional
    void deadlineAwareAiRoadmapAdaptsToShortAndLongDeadlinesStrictlyFromJd() {
        User recruiter = new User();
        recruiter.setEmail("jd-recruiter@test.edu");
        recruiter.setFullName("Recruiter Test");
        recruiter.setPasswordHash(passwordEncoder.encode("Pass12345"));
        recruiter.setRole(Role.RECRUITER);
        recruiter = userRepository.save(recruiter);

        JobPosting posting = new JobPosting();
        posting.setRecruiter(recruiter);
        posting.setCompanyName("FinLedger Systems");
        posting.setTitle("React UI Developer");
        posting.setPostingType(PostingType.INTERNSHIP);
        posting.setLocation("Pune");
        posting.setDescription("Build accessible dashboards using React, TypeScript, and Tailwind CSS.");
        posting.setStatus(PostingStatus.PUBLISHED);
        posting = jobPostingRepository.save(posting);

        var shortPlan = geminiRoadmapService.buildDeadlineRoadmap(posting.getId(), 4);
        assertThat(shortPlan.planMode()).isEqualTo("SHORT_SPRINT");
        assertThat(shortPlan.dailySchedule()).hasSize(4);
        assertThat(shortPlan.jdSkills()).isNotEmpty();
        assertThat(shortPlan.jdSkills().stream().map(s -> s.name().toLowerCase()).toList())
            .anyMatch(s -> s.contains("react"))
            .anyMatch(s -> s.contains("typescript"))
            .anyMatch(s -> s.contains("tailwind"))
            .noneMatch(s -> s.contains("kubernetes") || s.contains("python"));

        var longPlan = geminiRoadmapService.buildDeadlineRoadmap(posting.getId(), 21);
        assertThat(longPlan.planMode()).isEqualTo("DEEP_MASTERY");
        assertThat(longPlan.daysRemaining()).isEqualTo(21);
        assertThat(longPlan.dailySchedule()).isNotEmpty();
        assertThat(longPlan.jdSkills().get(0).keyConcepts()).isNotEmpty();
    }
}
