package com.placementportal.dto;

import com.placementportal.enums.ApplicationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateApplicationStatusRequest(
    @NotNull(message = "Target status is required")
    ApplicationStatus status,

    @Size(max = 500)
    String note,

    Integer currentRoundIndex
) {
    public UpdateApplicationStatusRequest(ApplicationStatus status, String note) {
        this(status, note, null);
    }
}
