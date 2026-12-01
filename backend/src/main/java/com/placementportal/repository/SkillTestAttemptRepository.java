package com.placementportal.repository;

import com.placementportal.entity.SkillTestAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SkillTestAttemptRepository extends JpaRepository<SkillTestAttempt, Long> {
    List<SkillTestAttempt> findByStudentIdAndSkillIdOrderByAttemptedAtDesc(Long studentId, Long skillId);
    List<SkillTestAttempt> findByStudentIdOrderByAttemptedAtDesc(Long studentId);
    Optional<SkillTestAttempt> findTopByStudentIdAndSkillIdOrderByScoreDesc(Long studentId, Long skillId);

    @Query("""
        select a from SkillTestAttempt a
        join fetch a.student
        join fetch a.skill
        order by a.attemptedAt desc
    """)
    List<SkillTestAttempt> findAllWithStudentAndSkillOrderByAttemptedAtDesc();
}
