package com.placementportal.dto;

import com.placementportal.enums.ApplicationStatus;
import com.placementportal.enums.Role;

import java.time.Instant;

public record ApplicationStatusHistoryDto(
    Long id,
    ApplicationStatus fromStatus,
    ApplicationStatus toStatus,
    String changedByName,
    Role changedByRole,
    String note,
    Instant changedAt
) {}
