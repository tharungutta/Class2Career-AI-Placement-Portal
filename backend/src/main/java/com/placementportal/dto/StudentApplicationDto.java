package com.placementportal.dto;

import com.placementportal.enums.ApplicationStatus;
import com.placementportal.enums.PostingType;

import java.time.Instant;
import java.util.List;

public record StudentApplicationDto(
    Long id,
    Long postingId,
    String postingTitle,
    String companyName,
    PostingType postingType,
    String location,
    ApplicationStatus status,
    String coverNote,
    Instant appliedAt,
    Instant updatedAt,
    List<ApplicationStatusHistoryDto> history
) {}
