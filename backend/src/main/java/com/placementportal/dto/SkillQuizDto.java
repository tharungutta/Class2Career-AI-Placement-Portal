package com.placementportal.dto;

import java.util.List;

public record SkillQuizDto(
    Long skillId,
    String skillName,
    String category,
    String quizSessionToken,
    int totalQuestions,
    int passingScore,
    int passingPercentage,
    long cooldownSecondsRemaining,
    boolean alreadyVerified,
    Integer bestScore,
    List<SkillQuizQuestionDto> questions
) {}
