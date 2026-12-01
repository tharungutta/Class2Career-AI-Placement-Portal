package com.placementportal.dto;

import java.time.Instant;
import java.util.List;

public record AtsReportDto(
    double score,
    String grade,
    int issuesFound,
    double pointsDeducted,
    boolean eligibleToApply,
    double requiredScore,
    String verdict,
    List<String> topFixes,
    List<AtsCategoryScoreDto> categories,
    List<AtsDeficitDto> deficits,
    List<String> matchedKeywords,
    List<String> recommendedKeywords,
    List<String> detectedSections,
    String resumeFilename,
    int wordCount,
    Instant analyzedAt,
    String extractedPreview,
    String ragEngine,
    String ragSummary,
    List<AtsRagSourceDto> ragSources
) {}
