package com.placementportal.dto;

import java.util.List;

public record AiPrepDayPlanDto(
    String dayLabel,
    String title,
    String intensity,
    String focusSummary,
    List<String> topics,
    String practiceTask,
    int studyHours
) {}
