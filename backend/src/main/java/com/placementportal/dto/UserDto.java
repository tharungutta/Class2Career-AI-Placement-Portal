package com.placementportal.dto;

import com.placementportal.enums.Role;

public record UserDto(
    Long id,
    String email,
    String fullName,
    Role role
) {}
