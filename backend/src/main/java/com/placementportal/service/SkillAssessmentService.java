package com.placementportal.service;

import com.placementportal.dto.*;
import com.placementportal.entity.*;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.*;
import com.placementportal.service.SkillQuestionBank.QuestionDef;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class SkillAssessmentService {

    public static final int TOTAL_QUESTIONS = 10;
    public static final int PASSING_SCORE = 7;

    private final SkillRepository skillRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final SkillTestAttemptRepository attemptRepository;
    private final UserRepository userRepository;
    private final StudentService studentService;

    public SkillAssessmentService(
        SkillRepository skillRepository,
        StudentProfileRepository studentProfileRepository,
        StudentSkillRepository studentSkillRepository,
        SkillTestAttemptRepository attemptRepository,
        UserRepository userRepository,
        StudentService studentService
    ) {
        this.skillRepository = skillRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.attemptRepository = attemptRepository;
        this.userRepository = userRepository;
        this.studentService = studentService;
    }

    @Transactional(readOnly = true)
    public SkillQuizDto getQuizForSkill(Long userId, Long skillId) {
        Skill skill = skillRepository.findById(skillId)
            .orElseThrow(() -> new ResourceNotFoundException("Skill not found"));
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        List<QuestionDef> defs = SkillQuestionBank.getQuestionsForSkill(skill.getName());
        List<SkillQuizQuestionDto> questions = new ArrayList<>();
        for (int i = 0; i < defs.size(); i++) {
            QuestionDef q = defs.get(i);
            questions.add(new SkillQuizQuestionDto(i + 1, q.prompt(), q.options(), q.topic()));
        }

        boolean alreadyVerified = studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
            .stream()
            .anyMatch(ss -> ss.getSkill().getId().equals(skillId));
        Integer bestScore = attemptRepository.findTopByStudentIdAndSkillIdOrderByScoreDesc(userId, skillId)
            .map(SkillTestAttempt::getScore)
            .orElse(null);

        return new SkillQuizDto(
            skill.getId(),
            skill.getName(),
            skill.getCategory(),
            defs.size(),
            PASSING_SCORE,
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

        List<QuestionDef> defs = SkillQuestionBank.getQuestionsForSkill(skill.getName());
        if (request == null || request.answers() == null || request.answers().size() != defs.size()) {
            throw new BadRequestException("Answer all " + defs.size() + " questions before submitting the assessment.");
        }

        int score = 0;
        List<SkillQuizQuestionFeedbackDto> feedback = new ArrayList<>();
        for (int i = 0; i < defs.size(); i++) {
            QuestionDef def = defs.get(i);
            Integer chosenObj = request.answers().get(i);
            int chosen = chosenObj != null ? chosenObj : -1;
            if (chosen < 0 || chosen >= def.options().size()) {
                throw new BadRequestException("Please select a valid option for Question " + (i + 1) + ".");
            }
            boolean correct = chosen == def.correctIndex();
            if (correct) {
                score++;
            }
            feedback.add(new SkillQuizQuestionFeedbackDto(
                i + 1,
                def.prompt(),
                def.options(),
                chosen,
                def.correctIndex(),
                correct,
                def.explanation()
            ));
        }

        boolean passed = score >= PASSING_SCORE;
        SkillTestAttempt attempt = new SkillTestAttempt();
        attempt.setStudent(user);
        attempt.setSkill(skill);
        attempt.setScore(score);
        attempt.setTotalQuestions(defs.size());
        attempt.setPassed(passed);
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

        StudentProfileDto updatedProfile = studentService.getProfile(userId);
        return new SkillQuizResultDto(
            skill.getId(),
            skill.getName(),
            score,
            defs.size(),
            PASSING_SCORE,
            passed,
            skillAdded,
            updatedProfile,
            feedback
        );
    }
}
