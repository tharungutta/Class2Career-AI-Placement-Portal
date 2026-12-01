package com.placementportal.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

public record SubmitSkillQuizRequest(
    String quizSessionToken,
    @NotNull List<Integer> answers,
    String autoSubmittedReason,
    List<ProctoringEventDto> proctoringEvents
) {
    public SubmitSkillQuizRequest(String quizSessionToken, List<Integer> answers) {
        this(quizSessionToken, answers, null, List.of());
    }

    public SubmitSkillQuizRequest(String quizSessionToken, List<Integer> answers, String autoSubmittedReason) {
        this(quizSessionToken, answers, autoSubmittedReason, List.of());
    }
}
