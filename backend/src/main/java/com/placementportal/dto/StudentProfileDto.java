package com.placementportal.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record StudentProfileDto(
    Long userId,
    String fullName,
    String email,
    String department,
    Integer graduationYear,
    BigDecimal cgpa,
    String bio,
    boolean hasPhoto,
    String photoUrl,
    boolean hasResume,
    String resumeFilename,
    String resumeUrl,
    Instant resumeUpdatedAt,
    BigDecimal atsScore,
    String atsGrade,
    Instant atsAnalyzedAt,
    boolean atsEligibleToApply,
    List<SkillDto> skills
) {}
