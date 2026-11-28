package com.placementportal.dto;

import java.util.List;

public record LearningRoadmapDto(
    int completedTasks,
    int totalTasks,
    int progressPercentage,
    List<MissingSkillRoadmapDto> items
) {}
