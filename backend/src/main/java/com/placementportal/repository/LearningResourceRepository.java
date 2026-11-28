package com.placementportal.repository;

import com.placementportal.entity.LearningResource;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LearningResourceRepository extends JpaRepository<LearningResource, Long> {
    List<LearningResource> findBySkillIdInOrderBySkillIdAscDisplayOrderAsc(List<Long> skillIds);
    List<LearningResource> findBySkillIdOrderByDisplayOrderAsc(Long skillId);
}
