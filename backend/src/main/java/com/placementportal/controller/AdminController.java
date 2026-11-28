package com.placementportal.controller;

import com.placementportal.dto.AdminDashboardDto;
import com.placementportal.service.AdminService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping
    public AdminDashboardDto getDashboard() {
        return adminService.getDashboard();
    }
}
