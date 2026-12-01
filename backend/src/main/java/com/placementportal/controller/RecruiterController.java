package com.placementportal.controller;

import com.placementportal.dto.*;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.DriveService;
import com.placementportal.service.RecruiterService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recruiter")
public class RecruiterController {

    private final RecruiterService recruiterService;
    private final DriveService driveService;

    public RecruiterController(RecruiterService recruiterService, DriveService driveService) {
        this.recruiterService = recruiterService;
        this.driveService = driveService;
    }

    @GetMapping("/company")
    public CompanyProfileDto getCompany(@AuthenticationPrincipal AuthenticatedUser principal) {
        return recruiterService.getCompanyProfile(principal.getId());
    }

    @PutMapping("/company")
    public CompanyProfileDto updateCompany(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody UpdateCompanyProfileRequest request
    ) {
        return recruiterService.updateCompanyProfile(principal.getId(), request);
    }

    @GetMapping("/postings")
    public List<PostingSummaryDto> listPostings(@AuthenticationPrincipal AuthenticatedUser principal) {
        return recruiterService.listOwnedPostings(principal.getId());
    }

    @GetMapping("/analytics")
    public List<RecruiterPostingAnalyticsDto> getPostingAnalytics(@AuthenticationPrincipal AuthenticatedUser principal) {
        return recruiterService.getPostingAnalytics(principal.getId());
    }

    @PostMapping("/postings")
    public ResponseEntity<PostingSummaryDto> createPosting(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody PostingUpsertRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(recruiterService.createPosting(principal.getId(), request));
    }

    @PutMapping("/postings/{id}")
    public PostingSummaryDto updatePosting(
        @PathVariable("id") Long id,
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody PostingUpsertRequest request
    ) {
        return recruiterService.updatePosting(principal.getId(), id, request);
    }

    @PostMapping("/postings/{id}/publish")
    public PostingSummaryDto publishPosting(
        @PathVariable("id") Long id,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return recruiterService.publishPosting(principal.getId(), id);
    }

    @PostMapping("/postings/{id}/close")
    public PostingSummaryDto closePosting(
        @PathVariable("id") Long id,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return recruiterService.closePosting(principal.getId(), id);
    }

    @PostMapping("/postings/{id}/clone")
    public ResponseEntity<PostingSummaryDto> clonePosting(
        @PathVariable("id") Long id,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(recruiterService.clonePosting(principal.getId(), id));
    }

    @GetMapping("/postings/{id}/applicants")
    public List<RecruiterApplicantDto> listApplicants(
        @PathVariable("id") Long id,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return recruiterService.listApplicants(principal.getId(), id);
    }

    @PatchMapping("/applications/{applicationId}/status")
    public RecruiterApplicantDto updateApplicationStatus(
        @PathVariable("applicationId") Long applicationId,
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody UpdateApplicationStatusRequest request
    ) {
        return recruiterService.updateApplicationStatus(principal.getId(), applicationId, request);
    }

    @PatchMapping("/applications/{applicationId}/evaluation")
    public RecruiterApplicantDto saveEvaluation(
        @PathVariable("applicationId") Long applicationId,
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody SaveApplicationEvaluationRequest request
    ) {
        return recruiterService.saveEvaluation(principal.getId(), applicationId, request);
    }

    @GetMapping("/drives")
    public List<PlacementDriveDto> listMyDrives(@AuthenticationPrincipal AuthenticatedUser principal) {
        return driveService.listRecruiterDrives(principal.getId());
    }

    @PostMapping("/drives")
    public ResponseEntity<PlacementDriveDto> createDrive(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody CreateDriveRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(driveService.createDrive(principal.getId(), request));
    }

    @DeleteMapping("/drives/{driveId}")
    public ResponseEntity<Void> deleteDrive(
        @PathVariable("driveId") Long driveId,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        driveService.deleteDrive(principal.getId(), driveId);
        return ResponseEntity.noContent().build();
    }
}
