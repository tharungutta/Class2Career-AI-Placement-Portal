package com.placementportal.dto;

import java.util.List;

public record AtsRagSourceDto(
    String sourceType,
    String title,
    int relevancePercent,
    String excerpt,
    List<String> matchedTerms,
    List<String> missingTerms
) {}
