package com.placementportal.security;

import com.placementportal.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final AppSecurityProperties props;

    public JwtAuthenticationFilter(
        JwtService jwtService,
        UserRepository userRepository,
        AppSecurityProperties props
    ) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.props = props;
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            String token = extractCookieToken(request);
            if (token != null) {
                JwtService.ParsedToken parsed = jwtService.parseToken(token);
                if (parsed != null) {
                    userRepository.findById(parsed.userId()).ifPresent(user -> {
                        AuthenticatedUser principal = new AuthenticatedUser(user);
                        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                            principal,
                            null,
                            principal.getAuthorities()
                        );
                        auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(auth);

                        String uri = request.getRequestURI();
                        if (!"/api/auth/logout".equals(uri) && props.getJwtExpirationSeconds() > 0) {
                            long remainingSeconds = Duration.between(Instant.now(), parsed.expiresAt()).getSeconds();
                            boolean explicitTouch = "/api/auth/touch".equals(uri) || "/api/auth/me".equals(uri);
                            long renewThreshold = Math.max(1L, props.getJwtExpirationSeconds() - 10L);
                            if (explicitTouch || remainingSeconds <= renewThreshold) {
                                String refreshedToken = jwtService.generateToken(user);
                                response.addHeader(
                                    HttpHeaders.SET_COOKIE,
                                    jwtService.buildAuthCookie(refreshedToken, props.getJwtExpirationSeconds()).toString()
                                );
                            }
                        }
                    });
                }
            }
        }
        filterChain.doFilter(request, response);
    }

    private String extractCookieToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (props.getCookieName().equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
