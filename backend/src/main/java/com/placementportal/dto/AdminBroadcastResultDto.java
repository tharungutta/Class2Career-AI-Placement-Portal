package com.placementportal.dto;

public record AdminBroadcastResultDto(
    Long postingId,
    String postingTitle,
    int notifiedCount
) {}
