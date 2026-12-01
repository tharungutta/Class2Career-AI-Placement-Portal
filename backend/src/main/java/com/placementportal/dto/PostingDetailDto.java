package com.placementportal.dto;

import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.PostingType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record PostingDetailDto(
    Long id,
    Long recruiterId,
    String title,
    String companyName,
    String companyIndustry,
    String companyWebsite,
    String companyLocation,
    String companyDescription,
    PostingType postingType,
    String location,
    String compensation,
    String description,
    PostingStatus status,
    BigDecimal minCgpa,
    List<String> eligibleDepartments,
    Integer eligibleGraduationYear,
    LocalDate applicationDeadline,
    Integer daysRemaining,
    List<SkillDto> requiredSkills,
    Instant publishedAt,
    Instant closedAt,
    Instant createdAt,
    SkillMatchDto skillMatch,
    EligibilityResultDto eligibility,
    LearningRoadmapDto roadmap,
    boolean alreadyApplied,
    StudentApplicationDto myApplication,
    List<String> hiringRounds
) {}
