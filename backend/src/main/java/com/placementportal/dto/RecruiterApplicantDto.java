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
    BigDecimal atsScore,
    boolean hasPhoto,
    String photoUrl,
    boolean hasResume,
    String resumeFilename,
    String resumeUrl,
    List<SkillDto> studentSkills,
    ApplicationStatus status,
    String coverNote,
    Integer dsaScore,
    Integer systemDesignScore,
    Integer hrScore,
    String evaluationSummary,
    Instant appliedAt,
    Instant updatedAt,
    SkillMatchDto skillMatch,
    EligibilityResultDto eligibility,
    List<ApplicationStatusHistoryDto> history,
    List<String> hiringRounds,
    int currentRoundIndex
) {}
