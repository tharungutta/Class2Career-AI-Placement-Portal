package com.placementportal.security;

public interface GoogleTokenVerifier {

    record GoogleUserClaims(String email, String fullName, boolean emailVerified) {}

    boolean isConfigured();

    String getClientId();

    GoogleUserClaims verify(String idToken);
}
