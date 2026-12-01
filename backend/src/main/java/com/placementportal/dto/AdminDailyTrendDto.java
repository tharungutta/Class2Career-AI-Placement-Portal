package com.placementportal.dto;

public record AdminDailyTrendDto(
    String dateLabel,
    long applicationsCount,
    long shortlistedCount,
    long selectedCount
) {}
