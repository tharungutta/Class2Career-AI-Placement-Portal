package com.placementportal.repository;

import com.placementportal.entity.LearningGoalProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LearningGoalProgressRepository extends JpaRepository<LearningGoalProgress, Long> {
    List<LearningGoalProgress> findByStudentIdAndPostingId(Long studentId, Long postingId);
    Optional<LearningGoalProgress> findByStudentIdAndPostingIdAndSkillIdAndLearningResourceId(
        Long studentId, Long postingId, Long skillId, Long learningResourceId
    );
}
