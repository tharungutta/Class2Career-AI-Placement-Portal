package com.placementportal.dto;

import java.time.Instant;

public record AlumniInsightDto(
    Long id,
    Long recruiterId,
    String authorName,
    Integer graduationYear,
    String currentRole,
    String insightType,
    String roundDetails,
    String resumeTips,
    boolean referralAvailable,
    Instant createdAt
) {}
