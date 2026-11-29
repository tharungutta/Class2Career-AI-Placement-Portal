package com.placementportal.dto;

import java.util.List;

public record CompanyProfileDto(
    Long id,
    Long recruiterId,
    String recruiterName,
    String companyName,
    String industry,
    String website,
    String location,
    String description,
    String contactEmail,
    long publishedOpeningsCount,
    List<String> activeRoles,
    boolean verified
) {}
