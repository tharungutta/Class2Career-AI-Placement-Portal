package com.placementportal.dto;

import java.util.List;

public record SkillQuizDto(
    Long skillId,
    String skillName,
    String category,
    int totalQuestions,
    int passingScore,
    boolean alreadyVerified,
    Integer bestScore,
    List<SkillQuizQuestionDto> questions
) {}
