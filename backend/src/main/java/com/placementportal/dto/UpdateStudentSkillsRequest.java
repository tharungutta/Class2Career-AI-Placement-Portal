package com.placementportal.dto;

import jakarta.validation.constraints.NotNull;
import java.util.List;

public record UpdateStudentSkillsRequest(
    @NotNull(message = "Skill IDs list is required")
    List<Long> skillIds
) {}
