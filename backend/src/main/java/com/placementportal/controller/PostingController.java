package com.placementportal.controller;

import com.placementportal.dto.*;
import com.placementportal.enums.PostingType;
import com.placementportal.security.AuthenticatedUser;
import com.placementportal.service.PostingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/postings")
public class PostingController {

    private final PostingService postingService;

    public PostingController(PostingService postingService) {
        this.postingService = postingService;
    }

    @GetMapping
    public List<PostingSummaryDto> listPublished(
        @RequestParam(value = "keyword", required = false) String keyword,
        @RequestParam(value = "type", required = false) PostingType type,
        @RequestParam(value = "location", required = false) String location,
        @RequestParam(value = "skillIds", required = false) List<Long> skillIds,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return postingService.listPublishedPostings(keyword, type, location, skillIds, principal);
    }

    @GetMapping("/{id}")
    public PostingDetailDto getDetail(
        @PathVariable("id") Long id,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return postingService.getPostingDetail(id, principal);
    }

    @PostMapping("/{id}/apply")
    public ResponseEntity<StudentApplicationDto> apply(
        @PathVariable("id") Long id,
        @Valid @RequestBody(required = false) ApplyRequest request,
        @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        StudentApplicationDto created = postingService.apply(id, principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
