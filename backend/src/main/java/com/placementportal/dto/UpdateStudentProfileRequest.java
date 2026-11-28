package com.placementportal.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record UpdateStudentProfileRequest(
    @NotBlank(message = "Full name is required")
    @Size(max = 150)
    String fullName,

    @Size(max = 120)
    String department,

    @Min(value = 2020, message = "Graduation year must be 2020 or later")
    @Max(value = 2035, message = "Graduation year must be 2035 or earlier")
    Integer graduationYear,

    @DecimalMin(value = "0.00", message = "CGPA must be between 0.00 and 10.00")
    @DecimalMax(value = "10.00", message = "CGPA must be between 0.00 and 10.00")
    BigDecimal cgpa,

    @Size(max = 1000)
    String bio,

    List<Long> skillIds
) {}
