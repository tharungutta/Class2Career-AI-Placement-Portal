package com.placementportal.controller;

import com.placementportal.dto.NotificationSummaryDto;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.NotificationService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public NotificationSummaryDto list(@AuthenticationPrincipal AuthenticatedUser principal) {
        return notificationService.listForUser(principal.getId());
    }

    @PostMapping("/{id}/read")
    public NotificationSummaryDto markRead(
        @AuthenticationPrincipal AuthenticatedUser principal,
        @PathVariable("id") Long id
    ) {
        return notificationService.markRead(principal.getId(), id);
    }

    @PostMapping("/read-all")
    public NotificationSummaryDto markAllRead(@AuthenticationPrincipal AuthenticatedUser principal) {
        return notificationService.markAllRead(principal.getId());
    }
}
