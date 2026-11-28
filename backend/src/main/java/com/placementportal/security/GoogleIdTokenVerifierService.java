package com.placementportal.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.UnauthorizedException;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.RSAPublicKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GoogleIdTokenVerifierService implements GoogleTokenVerifier {

    private static final String GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> VALID_ISSUERS = Set.of(
        "https://accounts.google.com",
        "accounts.google.com"
    );

    private final String clientId;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final Map<String, RSAPublicKey> cachedKeys = new ConcurrentHashMap<>();
    private volatile Instant cacheExpiresAt = Instant.EPOCH;

    public GoogleIdTokenVerifierService(
        @Value("${app.google.client-id:}") String clientId,
        ObjectMapper objectMapper
    ) {
        this.clientId = clientId != null ? clientId.trim() : "";
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    }

    @Override
    public boolean isConfigured() {
        return !clientId.isEmpty();
    }

    @Override
    public String getClientId() {
        return clientId;
    }

    @Override
    public GoogleUserClaims verify(String idToken) {
        if (!isConfigured()) {
            throw new BadRequestException("Google Sign-In is not configured on this server.");
        }
        if (idToken == null || idToken.isBlank()) {
            throw new UnauthorizedException("Missing Google credential token.");
        }

        String kid = extractKeyId(idToken);
        RSAPublicKey publicKey = resolvePublicKey(kid);

        Claims claims;
        try {
            claims = Jwts.parser()
                .verifyWith(publicKey)
                .requireAudience(clientId)
                .build()
                .parseSignedClaims(idToken)
                .getPayload();
        } catch (JwtException | IllegalArgumentException ex) {
            throw new UnauthorizedException("Invalid or expired Google Sign-In token.");
        }

        String issuer = claims.getIssuer();
        if (issuer == null || !VALID_ISSUERS.contains(issuer)) {
            throw new UnauthorizedException("Google token issuer mismatch.");
        }

        String email = claims.get("email", String.class);
        Boolean emailVerified = claims.get("email_verified", Boolean.class);
        String name = claims.get("name", String.class);

        if (email == null || email.isBlank() || !Boolean.TRUE.equals(emailVerified)) {
            throw new UnauthorizedException("Google account email is missing or not verified.");
        }

        String safeName = (name != null && !name.isBlank())
            ? name.trim()
            : email.substring(0, email.indexOf('@'));
        return new GoogleUserClaims(email.trim().toLowerCase(), safeName, true);
    }

    private String extractKeyId(String jwt) {
        try {
            String[] parts = jwt.split("\\.");
            if (parts.length < 3) {
                throw new UnauthorizedException("Malformed Google ID token.");
            }
            byte[] headerBytes = Base64.getUrlDecoder().decode(parts[0]);
            JsonNode header = objectMapper.readTree(new String(headerBytes, StandardCharsets.UTF_8));
            String kid = header.path("kid").asText("");
            if (kid.isBlank()) {
                throw new UnauthorizedException("Google ID token missing signing key ID.");
            }
            return kid;
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new UnauthorizedException("Invalid Google ID token header.");
        }
    }

    private RSAPublicKey resolvePublicKey(String kid) {
        RSAPublicKey key = cachedKeys.get(kid);
        if (key != null && Instant.now().isBefore(cacheExpiresAt)) {
            return key;
        }
        refreshGoogleCerts();
        RSAPublicKey refreshed = cachedKeys.get(kid);
        if (refreshed == null) {
            throw new UnauthorizedException("Unrecognized Google signing key.");
        }
        return refreshed;
    }

    private synchronized void refreshGoogleCerts() {
        try {
            HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(GOOGLE_CERTS_URL))
                .timeout(Duration.ofSeconds(10))
                .GET()
                .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                throw new UnauthorizedException("Could not retrieve Google signing certificates.");
            }
            JsonNode root = objectMapper.readTree(resp.body());
            JsonNode keys = root.path("keys");
            if (!keys.isArray()) {
                throw new UnauthorizedException("Unexpected Google JWK payload.");
            }
            KeyFactory kf = KeyFactory.getInstance("RSA");
            Map<String, RSAPublicKey> nextMap = new ConcurrentHashMap<>();
            for (JsonNode entry : keys) {
                String kty = entry.path("kty").asText("");
                String kid = entry.path("kid").asText("");
                String n = entry.path("n").asText("");
                String e = entry.path("e").asText("");
                if ("RSA".equals(kty) && !kid.isBlank() && !n.isBlank() && !e.isBlank()) {
                    BigInteger modulus = new BigInteger(1, Base64.getUrlDecoder().decode(n));
                    BigInteger exponent = new BigInteger(1, Base64.getUrlDecoder().decode(e));
                    RSAPublicKey pub = (RSAPublicKey) kf.generatePublic(new RSAPublicKeySpec(modulus, exponent));
                    nextMap.put(kid, pub);
                }
            }
            cachedKeys.clear();
            cachedKeys.putAll(nextMap);
            cacheExpiresAt = Instant.now().plusSeconds(3600);
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new UnauthorizedException("Unable to validate Google signing certificates.");
        }
    }
}
