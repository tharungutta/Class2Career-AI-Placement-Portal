package com.placementportal.dto;

public record EligibilityCheckItemDto(
    String criterion,
    String label,
    String requiredValue,
    String studentValue,
    boolean met
) {}
