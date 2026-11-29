package com.placementportal.dto;

import com.placementportal.enums.ApplicationStatus;
import com.placementportal.enums.PostingType;

import java.math.BigDecimal;
import java.time.Instant;

public record AdminApplicationRecordDto(
    Long applicationId,
    Long postingId,
    String postingTitle,
    String companyName,
    PostingType postingType,
    Long studentUserId,
    String studentName,
    String studentEmail,
    String department,
    Integer graduationYear,
    BigDecimal cgpa,
    boolean hasPhoto,
    String photoUrl,
    boolean hasResume,
    String resumeUrl,
    ApplicationStatus status,
    Instant appliedAt,
    Instant updatedAt,
    String latestNote
) {}
