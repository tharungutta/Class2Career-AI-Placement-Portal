package com.placementportal.controller;

import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.StudentService;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/students")
public class StudentMediaController {

    private final StudentService studentService;

    public StudentMediaController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping("/{userId}/photo")
    public ResponseEntity<byte[]> getPhoto(
        @PathVariable("userId") Long userId,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        StudentService.MediaPayload payload = studentService.loadAuthorizedPhoto(userId, principal);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(payload.contentType()))
            .cacheControl(CacheControl.noStore())
            .body(payload.data());
    }

    @GetMapping("/{userId}/resume")
    public ResponseEntity<byte[]> getResume(
        @PathVariable("userId") Long userId,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        StudentService.MediaPayload payload = studentService.loadAuthorizedResume(userId, principal);
        ContentDisposition disposition = ContentDisposition.inline()
            .filename(payload.filename(), StandardCharsets.UTF_8)
            .build();
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(payload.contentType()))
            .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
            .cacheControl(CacheControl.noStore())
            .body(payload.data());
    }
}
