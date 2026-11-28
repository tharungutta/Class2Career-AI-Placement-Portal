package com.placementportal.dto;

public record AtsDeficitDto(
    String categoryKey,
    String categoryLabel,
    String title,
    String suggestion,
    double pointsDeducted,
    String impact
) {}
