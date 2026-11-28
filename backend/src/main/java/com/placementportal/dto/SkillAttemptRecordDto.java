package com.placementportal.dto;

import java.time.Instant;
import java.util.List;

public record SkillAttemptRecordDto(
    Long id,
    int score,
    int totalQuestions,
    int percentage,
    boolean passed,
    List<String> missedTopics,
    Instant attemptedAt
) {}
