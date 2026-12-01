package com.placementportal.dto;

import java.util.List;

public record AdminDashboardDto(
    long publishedOpenings,
    long totalPostings,
    long totalApplications,
    long appliedCount,
    long shortlistedCount,
    long selectedCount,
    long rejectedCount,
    long upcomingDrivesCount,
    long jobCount,
    long internshipCount,
    List<CommonMissingSkillDto> commonMissingSkills,
    List<AdminDailyTrendDto> dailyApplicationTrend,
    List<AdminCompanyHiringStatDto> topHiringCompanies,
    List<AdminSkillSupplyDemandDto> skillDemandSupply
) {}
