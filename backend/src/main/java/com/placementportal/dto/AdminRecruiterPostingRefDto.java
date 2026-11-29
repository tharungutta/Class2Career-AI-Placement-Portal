package com.placementportal.dto;

import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.PostingType;

import java.time.LocalDate;

public record AdminRecruiterPostingRefDto(
    Long id,
    String title,
    PostingType postingType,
    PostingStatus status,
    String location,
    long applicantCount,
    LocalDate applicationDeadline
) {}
