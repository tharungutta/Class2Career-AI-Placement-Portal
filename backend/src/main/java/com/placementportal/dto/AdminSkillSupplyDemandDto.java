package com.placementportal.dto;

public record AdminSkillSupplyDemandDto(
    Long skillId,
    String skillName,
    String category,
    long demandingPostingsCount,
    long verifiedStudentsCount
) {}
