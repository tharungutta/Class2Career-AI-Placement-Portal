package com.placementportal.dto;

import java.time.Instant;
import java.util.List;

public record SkillAttemptHistoryGroupDto(
    Long skillId,
    String skillName,
    String category,
    boolean verified,
    int bestScore,
    int bestPercentage,
    long cooldownSecondsRemaining,
    Instant cooldownUntil,
    List<String> latestMissedTopics,
    List<SkillLearningLinkDto> recommendedResources,
    List<SkillAttemptRecordDto> attempts
) {}
