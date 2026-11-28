package com.placementportal.dto;

import java.util.List;

public record SkillQuizQuestionDto(
    int id,
    String questionKey,
    String prompt,
    List<String> options,
    String topic
) {}
