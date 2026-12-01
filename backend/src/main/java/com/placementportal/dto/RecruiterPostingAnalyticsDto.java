package com.placementportal.dto;

import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.PostingType;

public record RecruiterPostingAnalyticsDto(
    Long postingId,
    String postingTitle,
    PostingType postingType,
    PostingStatus status,
    long totalApplicants,
    long appliedCount,
    long shortlistedCount,
    long selectedCount,
    long rejectedCount,
    double avgSkillMatchPercent,
    long eligibleCount,
    double eligibilityPassPercent
) {}
