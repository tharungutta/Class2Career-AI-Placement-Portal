package com.placementportal.dto;

import java.time.Instant;
import java.util.List;

public record AdminRecruiterSummaryDto(
    Long userId,
    String fullName,
    String email,
    String companyName,
    String industry,
    String location,
    String website,
    String contactEmail,
    boolean verified,
    List<AdminRecruiterPostingRefDto> postings,
    Instant registeredAt
) {}
