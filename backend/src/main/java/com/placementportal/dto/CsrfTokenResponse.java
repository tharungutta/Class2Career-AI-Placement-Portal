package com.placementportal.dto;

public record CsrfTokenResponse(
    String token,
    String headerName,
    String parameterName
) {}
