package com.placementportal.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateRoadmapProgressRequest(
    @NotNull(message = "Posting ID is required")
    Long postingId,

    @NotNull(message = "Skill ID is required")
    Long skillId,

    @NotNull(message = "Learning resource ID is required")
    Long learningResourceId,

    boolean completed
) {}
