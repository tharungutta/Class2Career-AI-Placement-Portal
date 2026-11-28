package com.placementportal.repository;

import com.placementportal.entity.SkillTestAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SkillTestAttemptRepository extends JpaRepository<SkillTestAttempt, Long> {
    List<SkillTestAttempt> findByStudentIdAndSkillIdOrderByAttemptedAtDesc(Long studentId, Long skillId);
    List<SkillTestAttempt> findByStudentIdOrderByAttemptedAtDesc(Long studentId);
    Optional<SkillTestAttempt> findTopByStudentIdAndSkillIdOrderByScoreDesc(Long studentId, Long skillId);
}
