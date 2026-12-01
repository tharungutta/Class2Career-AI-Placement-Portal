package com.placementportal.dto;

import com.placementportal.enums.PostingType;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PostingUpsertRequest(
    @NotBlank(message = "Role title is required")
    @Size(max = 180)
    String title,

    @Size(max = 160)
    String companyName,

    @NotNull(message = "Posting type is required")
    PostingType postingType,

    @NotBlank(message = "Location is required")
    @Size(max = 150)
    String location,

    @Size(max = 120)
    String compensation,

    @NotBlank(message = "Description is required")
    @Size(max = 8000)
    String description,

    @DecimalMin(value = "0.00", message = "Minimum CGPA must be between 0.00 and 10.00")
    @DecimalMax(value = "10.00", message = "Minimum CGPA must be between 0.00 and 10.00")
    BigDecimal minCgpa,

    List<String> eligibleDepartments,

    @Min(value = 2020)
    @Max(value = 2035)
    Integer eligibleGraduationYear,

    LocalDate applicationDeadline,

    List<Long> requiredSkillIds,

    List<String> hiringRounds,

    boolean publishImmediately
) {}
