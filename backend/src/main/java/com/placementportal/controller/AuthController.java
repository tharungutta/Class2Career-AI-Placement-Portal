package com.placementportal.controller;

import com.placementportal.dto.CsrfTokenResponse;
import com.placementportal.dto.GoogleAuthConfigResponse;
import com.placementportal.dto.GoogleLoginRequest;
import com.placementportal.dto.LoginRequest;
import com.placementportal.dto.RegisterRequest;
import com.placementportal.dto.UserDto;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.security.GoogleTokenVerifier;
import com.placementportal.service.AuthService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final GoogleTokenVerifier googleTokenVerifier;

    public AuthController(AuthService authService, GoogleTokenVerifier googleTokenVerifier) {
        this.authService = authService;
        this.googleTokenVerifier = googleTokenVerifier;
    }

    @GetMapping("/google-config")
    public GoogleAuthConfigResponse googleConfig() {
        return new GoogleAuthConfigResponse(
            googleTokenVerifier.isConfigured(),
            googleTokenVerifier.getClientId()
        );
    }

    @GetMapping("/csrf")
    public CsrfTokenResponse csrf(CsrfToken csrfToken) {
        return new CsrfTokenResponse(
            csrfToken.getToken(),
            csrfToken.getHeaderName(),
            csrfToken.getParameterName()
        );
    }

    @PostMapping("/register")
    public ResponseEntity<UserDto> register(
        @Valid @RequestBody RegisterRequest request,
        HttpServletResponse response
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request, response));
    }

    @PostMapping("/login")
    public UserDto login(
        @Valid @RequestBody LoginRequest request,
        HttpServletResponse response
    ) {
        return authService.login(request, response);
    }

    @PostMapping("/google")
    public UserDto loginWithGoogle(
        @Valid @RequestBody GoogleLoginRequest request,
        HttpServletResponse response
    ) {
        return authService.loginWithGoogle(request, response);
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal AuthenticatedUser principal) {
        return authService.toDto(principal);
    }

    @PostMapping("/touch")
    public ResponseEntity<Void> touch() {
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletResponse response) {
        authService.logout(response);
        return ResponseEntity.noContent().build();
    }
}
