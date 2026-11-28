package com.placementportal.security;

import com.placementportal.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {

    public record ParsedToken(Long userId, Instant expiresAt) {}

    private final AppSecurityProperties props;
    private final SecretKey signingKey;

    public JwtService(AppSecurityProperties props) {
        this.props = props;
        this.signingKey = deriveKey(props.getJwtSecret());
    }

    private SecretKey deriveKey(String rawSecret) {
        String effective = (rawSecret == null || rawSecret.isBlank())
            ? "fallback-dev-only-secret-change-in-production-placementpath"
            : rawSecret;
        byte[] keyBytes = effective.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            try {
                keyBytes = MessageDigest.getInstance("SHA-256").digest(keyBytes);
            } catch (NoSuchAlgorithmException ex) {
                throw new IllegalStateException("SHA-256 unavailable", ex);
            }
        }
        return Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateToken(User user) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(props.getJwtExpirationSeconds());
        return Jwts.builder()
            .subject(String.valueOf(user.getId()))
            .claim("email", user.getEmail())
            .claim("role", user.getRole().name())
            .issuedAt(Date.from(now))
            .expiration(Date.from(expiry))
            .signWith(signingKey)
            .compact();
    }

    public ParsedToken parseToken(String token) {
        try {
            Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
            Date expiration = claims.getExpiration();
            Instant expiresAt = expiration != null ? expiration.toInstant() : Instant.now();
            return new ParsedToken(Long.parseLong(claims.getSubject()), expiresAt);
        } catch (JwtException | IllegalArgumentException ex) {
            return null;
        }
    }

    public Long parseUserId(String token) {
        ParsedToken parsed = parseToken(token);
        return parsed != null ? parsed.userId() : null;
    }

    public ResponseCookie buildAuthCookie(String token, long maxAgeSeconds) {
        return ResponseCookie.from(props.getCookieName(), token)
            .httpOnly(true)
            .secure(props.isCookieSecure())
            .path("/")
            .sameSite("Lax")
            .maxAge(maxAgeSeconds)
            .build();
    }
}
