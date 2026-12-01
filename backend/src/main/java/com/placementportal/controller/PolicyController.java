package com.placementportal.controller;

import com.placementportal.dto.StudentPolicyStatusDto;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.PlacementPolicyService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/policy")
public class PolicyController {

    private final PlacementPolicyService placementPolicyService;

    public PolicyController(PlacementPolicyService placementPolicyService) {
        this.placementPolicyService = placementPolicyService;
    }

    @GetMapping
    public StudentPolicyStatusDto getMyPolicyStatus(@AuthenticationPrincipal AuthenticatedUser principal) {
        if (principal == null) {
            var policy = placementPolicyService.getPolicy();
            return new StudentPolicyStatusDto(policy, 0, null, false, policy.dreamCtcThresholdLpa(), "");
        }
        return placementPolicyService.getStudentPolicyStatus(principal.getId());
    }
}
