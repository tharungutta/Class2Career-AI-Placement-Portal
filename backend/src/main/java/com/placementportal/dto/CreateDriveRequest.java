package com.placementportal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record CreateDriveRequest(
    @NotNull(message = "Posting ID is required")
    Long postingId,

    @NotBlank(message = "Drive title is required")
    @Size(max = 180)
    String title,

    @NotNull(message = "Drive date and time are required")
    Instant driveDate,

    @NotBlank(message = "Location or mode is required")
    @Size(max = 200)
    String locationOrMode,

    @Size(max = 1000)
    String instructions
) {}
