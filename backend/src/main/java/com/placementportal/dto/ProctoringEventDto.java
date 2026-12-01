package com.placementportal.dto;

public record ProctoringEventDto(
    String eventType,
    String detail,
    String timestamp,
    String snapshotDataUrl
) {
    public ProctoringEventDto(String eventType, String detail, String timestamp) {
        this(eventType, detail, timestamp, null);
    }
}
