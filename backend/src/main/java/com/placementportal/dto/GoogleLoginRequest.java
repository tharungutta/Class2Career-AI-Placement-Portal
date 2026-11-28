package com.placementportal.dto;

import com.placementportal.enums.Role;
import jakarta.validation.constraints.NotBlank;

public record GoogleLoginRequest(
    @NotBlank(message = "Google credential token is required")
    String credential,
    Role role,
    String companyName
) {}
