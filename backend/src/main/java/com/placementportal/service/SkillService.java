package com.placementportal.service;

import com.placementportal.dto.SkillDto;
import com.placementportal.entity.Skill;
import com.placementportal.repository.SkillRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SkillService {

    private final SkillRepository skillRepository;

    public SkillService(SkillRepository skillRepository) {
        this.skillRepository = skillRepository;
    }

    @Transactional(readOnly = true)
    public List<SkillDto> listAllSkills() {
        return skillRepository.findAllByOrderByCategoryAscNameAsc()
            .stream()
            .map(SkillService::toDto)
            .toList();
    }

    public static SkillDto toDto(Skill skill) {
        return new SkillDto(
            skill.getId(),
            skill.getName(),
            skill.getCategory(),
            skill.getDescription()
        );
    }
}
