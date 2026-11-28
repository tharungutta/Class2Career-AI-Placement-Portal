package com.placementportal.dto;

import java.util.List;

public record SkillLearningLinkDto(
    Long id,
    String title,
    String provider,
    String resourceUrl,
    String resourceType,
    String practiceTask,
    int estimatedMinutes
) {}
