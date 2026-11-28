package com.placementportal.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

public record SubmitSkillQuizRequest(
    @NotNull List<Integer> answers
) {}
