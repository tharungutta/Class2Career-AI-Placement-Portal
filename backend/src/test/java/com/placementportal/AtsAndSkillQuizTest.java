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
import java.util.List;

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
    void everyCatalogSkillHasTenValidUniqueMcqQuestions() {
        List<Skill> skills = skillRepository.findAllByOrderByCategoryAscNameAsc();
        assertThat(skills).hasSizeGreaterThanOrEqualTo(18);

        for (Skill skill : skills) {
            List<SkillQuestionBank.QuestionDef> defs = SkillQuestionBank.getQuestionsForSkill(skill.getName());
            assertThat(defs).as("Quiz for " + skill.getName()).hasSize(10);
            int[] counts = new int[4];
            for (SkillQuestionBank.QuestionDef q : defs) {
                assertThat(q.prompt()).isNotBlank();
                assertThat(q.options()).hasSize(4);
                assertThat(q.correctIndex()).isBetween(0, 3);
                assertThat(q.explanation()).isNotBlank();
                counts[q.correctIndex()]++;
            }
            assertThat(counts[0]).as(skill.getName() + " A count").isBetween(2, 3);
            assertThat(counts[1]).as(skill.getName() + " B count").isBetween(2, 3);
            assertThat(counts[2]).as(skill.getName() + " C count").isBetween(2, 3);
            assertThat(counts[3]).as(skill.getName() + " D count").isBetween(2, 3);
        }
    }

    @Test
    @Transactional
    void quizPassAddsVerifiedSkillWhileLowScoreDoesNot() {
        User student = new User();
        student.setEmail("quiz-student@test.edu");
        student.setFullName("Quiz Tester");
        student.setPasswordHash(passwordEncoder.encode("Pass12345"));
        student.setRole(Role.STUDENT);
        student = userRepository.save(student);

        StudentProfile profile = new StudentProfile();
        profile.setUser(student);
        studentProfileRepository.save(profile);

        Skill python = skillRepository.findAllByOrderByCategoryAscNameAsc().stream()
            .filter(s -> s.getName().equalsIgnoreCase("Python"))
            .findFirst()
            .orElseThrow();

        var quiz = skillAssessmentService.getQuizForSkill(student.getId(), python.getId());
        assertThat(quiz.questions()).hasSize(10);

        List<SkillQuestionBank.QuestionDef> defs = SkillQuestionBank.getQuestionsForSkill("Python");
        List<Integer> wrongAnswers = new ArrayList<>();
        List<Integer> rightAnswers = new ArrayList<>();
        for (SkillQuestionBank.QuestionDef def : defs) {
            wrongAnswers.add((def.correctIndex() + 1) % 4);
            rightAnswers.add(def.correctIndex());
        }

        var failed = skillAssessmentService.submitQuiz(student.getId(), python.getId(), new SubmitSkillQuizRequest(wrongAnswers));
        assertThat(failed.passed()).isFalse();
        assertThat(failed.score()).isZero();
        assertThat(failed.updatedProfile().skills()).isEmpty();

        var passed = skillAssessmentService.submitQuiz(student.getId(), python.getId(), new SubmitSkillQuizRequest(rightAnswers));
        assertThat(passed.passed()).isTrue();
        assertThat(passed.score()).isEqualTo(10);
        assertThat(passed.skillAdded()).isTrue();
        assertThat(passed.updatedProfile().skills())
            .extracting(s -> s.name())
            .containsExactly("Python");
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
