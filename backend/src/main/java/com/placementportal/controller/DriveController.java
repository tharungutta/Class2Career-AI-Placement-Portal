package com.placementportal.controller;

import com.placementportal.dto.PlacementDriveDto;
import com.placementportal.service.DriveService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/drives")
public class DriveController {

    private final DriveService driveService;

    public DriveController(DriveService driveService) {
        this.driveService = driveService;
    }

    @GetMapping
    public List<PlacementDriveDto> listUpcomingDrives() {
        return driveService.listUpcomingDrives();
    }
}
