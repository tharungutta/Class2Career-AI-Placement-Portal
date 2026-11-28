package com.placementportal.dto;

public record GoogleAuthConfigResponse(
    boolean enabled,
    String clientId
) {}
