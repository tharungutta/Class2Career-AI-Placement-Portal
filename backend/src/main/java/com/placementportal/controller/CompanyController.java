package com.placementportal.controller;

import com.placementportal.dto.AlumniInsightDto;
import com.placementportal.dto.CompanyProfileDto;
import com.placementportal.dto.CreateAlumniInsightRequest;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.CompanyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {

    private final CompanyService companyService;

    public CompanyController(CompanyService companyService) {
        this.companyService = companyService;
    }

    @GetMapping
    public List<CompanyProfileDto> listCompanies() {
        return companyService.listCompanyDirectory();
    }

    @GetMapping("/{recruiterId}/insights")
    public List<AlumniInsightDto> listCompanyInsights(@PathVariable("recruiterId") Long recruiterId) {
        return companyService.listCompanyInsights(recruiterId);
    }

    @PostMapping("/{recruiterId}/insights")
    public ResponseEntity<AlumniInsightDto> createCompanyInsight(
        @PathVariable("recruiterId") Long recruiterId,
        @AuthenticationPrincipal AuthenticatedUser principal,
        @Valid @RequestBody CreateAlumniInsightRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(companyService.createInsight(recruiterId, principal.getId(), request));
    }
}
