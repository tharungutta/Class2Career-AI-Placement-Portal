package com.placementportal.dto;

import com.placementportal.enums.ResourceType;

import java.time.Instant;

public record LearningResourceProgressDto(
    Long id,
    Long skillId,
    String title,
    String provider,
    String resourceUrl,
    ResourceType resourceType,
    String practiceTask,
    int estimatedMinutes,
    int displayOrder,
    boolean completed,
    Instant completedAt
) {}
