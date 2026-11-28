package com.placementportal.dto;

import java.util.List;

public record SkillQuizResultDto(
    Long skillId,
    String skillName,
    int score,
    int totalQuestions,
    int passingScore,
    int percentage,
    boolean passed,
    boolean skillAdded,
    long cooldownSecondsRemaining,
    String autoSubmittedReason,
    List<String> missedTopics,
    List<SkillLearningLinkDto> recommendedResources,
    StudentProfileDto updatedProfile,
    List<SkillQuizQuestionFeedbackDto> feedback
) {}
