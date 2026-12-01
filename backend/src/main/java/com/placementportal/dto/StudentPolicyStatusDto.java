package com.placementportal.dto;

import java.math.BigDecimal;

public record StudentPolicyStatusDto(
    PlacementPolicyDto policy,
    int selectedOffersCount,
    BigDecimal highestSelectedCtcLpa,
    boolean applicationsLockedForStandardRoles,
    BigDecimal minNextEligibleCtcLpa,
    String summaryMessage
) {}
