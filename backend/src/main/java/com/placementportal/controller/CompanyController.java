package com.placementportal.controller;

import com.placementportal.dto.CompanyProfileDto;
import com.placementportal.service.CompanyService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
}
