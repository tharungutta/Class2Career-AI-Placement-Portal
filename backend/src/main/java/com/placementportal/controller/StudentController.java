package com.placementportal.controller;

import com.placementportal.dto.*;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.AtsAnalysisService;
import com.placementportal.service.GeminiRoadmapService;
import com.placementportal.service.PostingService;
import com.placementportal.service.SkillAssessmentService;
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
    private final AtsAnalysisService atsAnalysisService;
    private final SkillAssessmentService skillAssessmentService;
    private final GeminiRoadmapService geminiRoadmapService;
    private final PostingService postingService;

    public StudentController(
        StudentService studentService,
        AtsAnalysisService atsAnalysisService,
        SkillAssessmentService skillAssessmentService,
        GeminiRoadmapService geminiRoadmapService,
        PostingService postingService
    ) {
        this.studentService = studentService;
        this.atsAnalysisService = atsAnalysisService;
        this.skillAssessmentService = skillAssessmentService;
        this.geminiRoadmapService = geminiRoadmapService;
        this.postingService = postingService;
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

    @GetMapping("/missed-opportunities")
    public List<PostingSummaryDto> missedOpportunities(@AuthenticationPrincipal AuthenticatedUser principal) {
        return postingService.listMissedOpportunities(principal);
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

    @GetMapping("/ats-report")
    public AtsReportDto getAtsReport(@AuthenticationPrincipal AuthenticatedUser principal) {
        return atsAnalysisService.getLatestReport(principal.getId());
    }

    @PostMapping("/ats-check")
    public AtsReportDto checkStoredResumeAts(@AuthenticationPrincipal AuthenticatedUser principal) {
        return atsAnalysisService.analyzeProfileResume(principal.getId(), null);
    }

    @PostMapping(value = "/ats-check/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AtsReportDto checkUploadedResumeAts(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @RequestParam("file") MultipartFile file
    ) {
        return atsAnalysisService.analyzeProfileResume(principal.getId(), file);
    }

    @GetMapping("/skill-tests/{skillId}")
    public SkillQuizDto getSkillQuiz(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @PathVariable("skillId") Long skillId
    ) {
        return skillAssessmentService.getQuizForSkill(principal.getId(), skillId);
    }

    @GetMapping("/skill-history")
    public List<SkillAttemptHistoryGroupDto> getSkillHistory(@AuthenticationPrincipal AuthenticatedUser principal) {
        return skillAssessmentService.getSkillHistory(principal.getId());
    }

    @PostMapping("/skill-tests/{skillId}/submit")
    public SkillQuizResultDto submitSkillQuiz(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @PathVariable("skillId") Long skillId,
        @Valid @RequestBody SubmitSkillQuizRequest request
    ) {
        return skillAssessmentService.submitQuiz(principal.getId(), skillId, request);
    }

    @GetMapping("/ai-roadmap/{postingId}")
    public AiPrepRoadmapDto getAiDeadlineRoadmap(
        @PathVariable("postingId") Long postingId,
        @RequestParam(value = "customDays", required = false) Integer customDays
    ) {
        return geminiRoadmapService.buildDeadlineRoadmap(postingId, customDays);
    }
}
