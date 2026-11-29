package com.placementportal.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record SaveApplicationEvaluationRequest(
    @Min(0) @Max(10) Integer dsaScore,
    @Min(0) @Max(10) Integer systemDesignScore,
    @Min(0) @Max(10) Integer hrScore,
    @Size(max = 500) String evaluationSummary
) {}
