package com.placementportal.repository;

import com.placementportal.entity.Skill;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SkillRepository extends JpaRepository<Skill, Long> {
    List<Skill> findAllByOrderByCategoryAscNameAsc();
    List<Skill> findByIdIn(List<Long> ids);
    Optional<Skill> findByNameIgnoreCase(String name);
}
