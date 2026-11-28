package com.placementportal.dto;

import java.util.List;

public record EligibilityResultDto(
    boolean hasCriteria,
    boolean eligible,
    String summary,
    List<EligibilityCheckItemDto> checks
) {}
