package com.placementportal.dto;

import com.placementportal.enums.ApplicationStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record RecruiterApplicantDto(
    Long applicationId,
    Long studentId,
    String studentName,
    String studentEmail,
    String department,
    Integer graduationYear,
    BigDecimal cgpa,
    List<SkillDto> studentSkills,
    ApplicationStatus status,
    String coverNote,
    Instant appliedAt,
    Instant updatedAt,
    SkillMatchDto skillMatch,
    EligibilityResultDto eligibility,
    List<ApplicationStatusHistoryDto> history
) {}
