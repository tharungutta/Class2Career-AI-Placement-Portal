package com.placementportal.controller;

import com.placementportal.dto.*;
import com.placementportal.enums.ApplicationStatus;
import com.placementportal.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public AdminDashboardDto getDashboard() {
        return adminService.getDashboard();
    }

    @GetMapping("/students")
    public List<AdminStudentSummaryDto> listStudents() {
        return adminService.listStudents();
    }

    @GetMapping("/recruiters")
    public List<AdminRecruiterSummaryDto> listRecruiters() {
        return adminService.listRecruiters();
    }

    @PatchMapping("/recruiters/{userId}/verify")
    public ResponseEntity<Void> verifyRecruiter(
        @PathVariable("userId") Long userId,
        @RequestParam(value = "verified", defaultValue = "true") boolean verified
    ) {
        adminService.verifyRecruiter(userId, verified);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/openings")
    public List<PostingSummaryDto> listPublishedOpenings() {
        return adminService.listPublishedOpenings();
    }

    @PostMapping("/openings/{postingId}/broadcast")
    public AdminBroadcastResultDto broadcastOpening(@PathVariable("postingId") Long postingId) {
        return adminService.broadcastOpening(postingId);
    }

    @GetMapping("/applications")
    public List<AdminApplicationRecordDto> listApplications(
        @RequestParam(value = "status", required = false) ApplicationStatus status
    ) {
        return adminService.listApplications(status);
    }

    @GetMapping("/department-report")
    public List<DepartmentReportRowDto> getDepartmentReport() {
        return adminService.getDepartmentReport();
    }

    @GetMapping("/proctoring-logs")
    public List<AdminProctoringLogDto> listProctoringLogs() {
        return adminService.listProctoringLogs();
    }

    @PostMapping("/proctoring-logs/{attemptId}/override")
    public ResponseEntity<Void> overrideProctoringAttempt(
        @PathVariable("attemptId") Long attemptId,
        @RequestBody(required = false) ProctoringOverrideRequest request
    ) {
        adminService.overrideProctoringAttempt(attemptId, request != null ? request.note() : null);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/policy")
    public PlacementPolicyDto getPolicy() {
        return adminService.getPolicy();
    }

    @PutMapping("/policy")
    public PlacementPolicyDto updatePolicy(@RequestBody PlacementPolicyDto request) {
        return adminService.updatePolicy(request);
    }

    @PostMapping("/drives/send-reminders")
    public DriveReminderResultDto sendDriveReminders() {
        return adminService.sendDriveAndDeadlineReminders();
    }
}
