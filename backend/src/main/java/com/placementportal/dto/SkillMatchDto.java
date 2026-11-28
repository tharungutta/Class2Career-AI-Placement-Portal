package com.placementportal.dto;

import java.util.List;

public record SkillMatchDto(
    Integer matchPercentage,
    int matchedCount,
    int requiredCount,
    boolean noRequiredSkills,
    List<SkillDto> matchedSkills,
    List<SkillDto> missingSkills,
    String explanation
) {}
