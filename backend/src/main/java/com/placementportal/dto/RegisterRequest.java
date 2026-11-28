package com.placementportal.dto;

import com.placementportal.enums.Role;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record RegisterRequest(
    @NotBlank(message = "Full name is required")
    @Size(max = 150, message = "Full name must be at most 150 characters")
    String fullName,

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Size(max = 255)
    String email,

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters")
    String password,

    @NotNull(message = "Role is required")
    Role role,

    @Size(max = 160)
    String companyName,

    @Size(max = 120)
    String department,

    @Min(value = 2020, message = "Graduation year must be 2020 or later")
    @Max(value = 2035, message = "Graduation year must be 2035 or earlier")
    Integer graduationYear,

    @DecimalMin(value = "0.00", message = "CGPA must be between 0.00 and 10.00")
    @DecimalMax(value = "10.00", message = "CGPA must be between 0.00 and 10.00")
    BigDecimal cgpa
) {}
