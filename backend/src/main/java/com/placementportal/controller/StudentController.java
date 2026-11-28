package com.placementportal.controller;

import com.placementportal.dto.*;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.StudentService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/students/me")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping
    public StudentProfileDto getProfile(@AuthenticationPrincipal AuthenticatedUser principal) {
        return studentService.getProfile(principal.getId());
    }

    @PutMapping
    public StudentProfileDto updateProfile(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody UpdateStudentProfileRequest request
    ) {
        return studentService.updateProfile(principal.getId(), request);
    }

    @PutMapping("/skills")
    public StudentProfileDto updateSkills(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody UpdateStudentSkillsRequest request
    ) {
        return studentService.updateSkills(principal.getId(), request);
    }

    @GetMapping("/recommendations")
    public List<PostingSummaryDto> recommendations(@AuthenticationPrincipal AuthenticatedUser principal) {
        return studentService.getRecommendations(principal.getId());
    }

    @PutMapping("/roadmap-progress")
    public LearningRoadmapDto updateRoadmapProgress(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody UpdateRoadmapProgressRequest request
    ) {
        return studentService.updateRoadmapProgress(principal.getId(), request);
    }

    @PostMapping(value = "/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public StudentProfileDto uploadPhoto(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @RequestParam("file") MultipartFile file
    ) {
        return studentService.uploadPhoto(principal.getId(), file);
    }

    @DeleteMapping("/photo")
    public StudentProfileDto deletePhoto(@AuthenticationPrincipal AuthenticatedUser principal) {
        return studentService.deletePhoto(principal.getId());
    }

    @PostMapping(value = "/resume", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public StudentProfileDto uploadResume(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @RequestParam("file") MultipartFile file
    ) {
        return studentService.uploadResume(principal.getId(), file);
    }

    @DeleteMapping("/resume")
    public StudentProfileDto deleteResume(@AuthenticationPrincipal AuthenticatedUser principal) {
        return studentService.deleteResume(principal.getId());
    }
}
