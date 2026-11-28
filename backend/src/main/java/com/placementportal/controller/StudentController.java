package com.placementportal.controller;

import com.placementportal.dto.*;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.StudentService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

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
}
