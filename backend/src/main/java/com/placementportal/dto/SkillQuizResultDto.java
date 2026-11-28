package com.placementportal.dto;

import java.util.List;

public record SkillQuizResultDto(
    Long skillId,
    String skillName,
    int score,
    int totalQuestions,
    int passingScore,
    boolean passed,
    boolean skillAdded,
    StudentProfileDto updatedProfile,
    List<SkillQuizQuestionFeedbackDto> feedback
) {}
