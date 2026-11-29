package com.placementportal.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record AdminStudentSummaryDto(
    Long userId,
    String fullName,
    String email,
    String department,
    Integer graduationYear,
    BigDecimal cgpa,
    BigDecimal atsScore,
    String atsGrade,
    boolean hasPhoto,
    String photoUrl,
    boolean hasResume,
    String resumeFilename,
    String resumeUrl,
    List<SkillDto> skills,
    long applicationsCount,
    long shortlistedCount,
    long selectedCount,
    Instant registeredAt
) {}
