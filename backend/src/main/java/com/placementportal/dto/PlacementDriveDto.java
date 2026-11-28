package com.placementportal.dto;

import com.placementportal.enums.PostingType;

import java.time.Instant;

public record PlacementDriveDto(
    Long id,
    Long postingId,
    String postingTitle,
    String companyName,
    PostingType postingType,
    Long recruiterId,
    String title,
    Instant driveDate,
    String locationOrMode,
    String instructions
) {}
