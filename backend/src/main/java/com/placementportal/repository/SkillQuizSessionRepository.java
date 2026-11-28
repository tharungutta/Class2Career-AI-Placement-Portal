package com.placementportal.repository;

import com.placementportal.entity.SkillQuizSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SkillQuizSessionRepository extends JpaRepository<SkillQuizSession, Long> {
    Optional<SkillQuizSession> findBySessionTokenAndStudentIdAndSkillId(String sessionToken, Long studentId, Long skillId);
    Optional<SkillQuizSession> findTopByStudentIdAndSkillIdAndSubmittedFalseOrderByCreatedAtDesc(Long studentId, Long skillId);
}
