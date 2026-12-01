package com.placementportal.dto;

public record AdminCompanyHiringStatDto(
    String companyName,
    long publishedOpenings,
    long totalApplications,
    long shortlistedCount,
    long selectedCount
) {}
