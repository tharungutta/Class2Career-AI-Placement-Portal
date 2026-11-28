package com.placementportal.controller;

import com.placementportal.dto.StudentApplicationDto;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.ApplicationService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/applications/me")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @GetMapping
    public List<StudentApplicationDto> myApplications(@AuthenticationPrincipal AuthenticatedUser principal) {
        return applicationService.listStudentApplications(principal.getId());
    }
}
