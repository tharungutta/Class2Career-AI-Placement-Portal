package com.placementportal.dto;

public record DepartmentReportRowDto(
    String department,
    long totalStudents,
    long appliedStudents,
    long shortlistedCount,
    long selectedCount,
    double averageCgpa,
    double averageAtsScore,
    String topCompensation
) {}
