package com.placementportal.dto;

import java.time.Instant;

public record NotificationDto(
    Long id,
    String type,
    String title,
    String message,
    String linkUrl,
    boolean read,
    Instant createdAt
) {}
