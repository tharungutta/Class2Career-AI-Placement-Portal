package com.placementportal.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateAlumniInsightRequest(
    Integer graduationYear,
    @NotBlank String currentRole,
    @NotBlank String insightType,
    @NotBlank String roundDetails,
    String resumeTips,
    boolean referralAvailable
) {}
