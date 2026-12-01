package com.placementportal.dto;

import java.time.Instant;
import java.util.List;

public record AdminProctoringLogDto(
    Long attemptId,
    Long studentId,
    String studentName,
    String studentEmail,
    Long skillId,
    String skillName,
    int score,
    int totalQuestions,
    int percentage,
    boolean passed,
    int violationCount,
    String autoSubmittedReason,
    List<ProctoringEventDto> proctoringEvents,
    boolean adminOverrideVerified,
    String overrideNote,
    Instant attemptedAt
) {}
