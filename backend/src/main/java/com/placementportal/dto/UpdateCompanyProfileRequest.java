package com.placementportal.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateCompanyProfileRequest(
    @NotBlank(message = "Company name is required")
    @Size(max = 160)
    String companyName,

    @Size(max = 120)
    String industry,

    @Size(max = 300)
    String website,

    @Size(max = 150)
    String location,

    @Size(max = 1500)
    String description,

    @Email(message = "Enter a valid contact email")
    @Size(max = 255)
    String contactEmail
) {}
