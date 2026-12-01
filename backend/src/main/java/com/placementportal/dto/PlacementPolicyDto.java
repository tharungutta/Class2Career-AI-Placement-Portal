package com.placementportal.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record PlacementPolicyDto(
    boolean lockAfterSelection,
    int maxCoreOffers,
    int maxDreamOffers,
    BigDecimal dreamCtcThresholdLpa,
    BigDecimal upgradeMultiplier,
    Instant updatedAt
) {}
