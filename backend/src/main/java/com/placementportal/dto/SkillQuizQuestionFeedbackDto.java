package com.placementportal.dto;

import java.util.List;

public record SkillQuizQuestionFeedbackDto(
    int questionId,
    String questionKey,
    String topic,
    String prompt,
    List<String> options,
    int selectedIndex,
    int correctIndex,
    boolean correct,
    String explanation
) {}
