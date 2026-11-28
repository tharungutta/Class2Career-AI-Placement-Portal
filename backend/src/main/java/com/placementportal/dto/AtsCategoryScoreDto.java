package com.placementportal.dto;

public record AtsCategoryScoreDto(
    String key,
    String label,
    double score,
    double maxScore,
    int deductionsCount,
    String status
) {}
