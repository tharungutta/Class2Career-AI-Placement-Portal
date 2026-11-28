package com.placementportal.dto;

import java.time.LocalDate;
import java.util.List;

public record AiPrepRoadmapDto(
    Long postingId,
    String postingTitle,
    String companyName,
    String jobDescription,
    LocalDate applicationDeadline,
    int daysRemaining,
    String planMode,
    String strategyTitle,
    String timelineSubtitle,
    String engineUsed,
    List<AiPrepSkillDto> jdSkills,
    List<AiPrepDayPlanDto> dailySchedule
) {}
