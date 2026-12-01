package com.placementportal.dto;

public record DriveReminderResultDto(
    int upcomingDrivesCount,
    int closingPostingsCount,
    int notificationsSent,
    String digestMessage
) {}
