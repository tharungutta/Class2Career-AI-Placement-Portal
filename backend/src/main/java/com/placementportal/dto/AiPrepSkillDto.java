package com.placementportal.dto;

import java.util.List;

public record AiPrepSkillDto(
    String name,
    String category,
    String priority,
    String rationale,
    List<String> keyConcepts
) {}
