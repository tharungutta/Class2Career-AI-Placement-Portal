package com.placementportal.dto;

public record CommonMissingSkillDto(
    Long skillId,
    String skillName,
    String category,
    long missingApplicationCount
) {}
