package com.placementportal.dto;

import java.util.List;

public record MissingSkillRoadmapDto(
    Long skillId,
    String skillName,
    String category,
    String practiceTask,
    List<LearningResourceProgressDto> resources
) {}
