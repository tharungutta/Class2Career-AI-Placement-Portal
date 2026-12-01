package com.placementportal.dto;

import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.PostingType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record PostingSummaryDto(
    Long id,
    String title,
    String companyName,
    Long companyId,
    PostingType postingType,
    String location,
    String compensation,
    PostingStatus status,
    BigDecimal minCgpa,
    List<String> eligibleDepartments,
    Integer eligibleGraduationYear,
    LocalDate applicationDeadline,
    Integer daysRemaining,
    List<SkillDto> requiredSkills,
    long applicantCount,
    Instant publishedAt,
    Instant createdAt,
    SkillMatchDto skillMatch,
    EligibilityResultDto eligibility,
    List<String> hiringRounds
) {
    public PostingSummaryDto(
        Long id, String title, String companyName, Long companyId, PostingType postingType,
        String location, String compensation, PostingStatus status, BigDecimal minCgpa,
        List<String> eligibleDepartments, Integer eligibleGraduationYear, LocalDate applicationDeadline,
        Integer daysRemaining, List<SkillDto> requiredSkills, long applicantCount,
        Instant publishedAt, Instant createdAt, SkillMatchDto skillMatch, EligibilityResultDto eligibility
    ) {
        this(id, title, companyName, companyId, postingType, location, compensation, status, minCgpa,
            eligibleDepartments, eligibleGraduationYear, applicationDeadline, daysRemaining,
            requiredSkills, applicantCount, publishedAt, createdAt, skillMatch, eligibility, List.of());
    }
}
