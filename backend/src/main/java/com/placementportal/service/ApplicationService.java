package com.placementportal.service;

import com.placementportal.dto.ApplicationStatusHistoryDto;
import com.placementportal.dto.StudentApplicationDto;
import com.placementportal.entity.Application;
import com.placementportal.entity.ApplicationStatusHistory;
import com.placementportal.entity.JobPosting;
import com.placementportal.repository.ApplicationRepository;
import com.placementportal.repository.ApplicationStatusHistoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final ApplicationStatusHistoryRepository historyRepository;

    public ApplicationService(
        ApplicationRepository applicationRepository,
        ApplicationStatusHistoryRepository historyRepository
    ) {
        this.applicationRepository = applicationRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional(readOnly = true)
    public List<StudentApplicationDto> listStudentApplications(Long studentId) {
        List<Application> applications = applicationRepository.findByStudentIdWithPosting(studentId);
        if (applications.isEmpty()) {
            return List.of();
        }
        List<Long> appIds = applications.stream().map(Application::getId).toList();
        Map<Long, List<ApplicationStatusHistory>> historyByApp = historyRepository
            .findByApplicationIdInWithActor(appIds)
            .stream()
            .collect(Collectors.groupingBy(h -> h.getApplication().getId()));

        return applications.stream()
            .map(app -> toStudentApplicationDto(app, historyByApp.getOrDefault(app.getId(), List.of())))
            .toList();
    }

    public static StudentApplicationDto toStudentApplicationDto(
        Application app,
        List<ApplicationStatusHistory> history
    ) {
        JobPosting posting = app.getPosting();
        var deadline = PostingService.effectiveDeadline(posting);
        return new StudentApplicationDto(
            app.getId(),
            posting.getId(),
            posting.getTitle(),
            posting.getCompanyName(),
            posting.getPostingType(),
            posting.getLocation(),
            deadline,
            PostingService.computeDaysRemaining(deadline),
            app.getStatus(),
            app.getCoverNote(),
            app.getAppliedAt(),
            app.getUpdatedAt(),
            history.stream().map(ApplicationService::toHistoryDto).toList(),
            PostingService.parseHiringRounds(posting.getHiringRoundsJson()),
            app.getCurrentRoundIndex()
        );
    }

    public static ApplicationStatusHistoryDto toHistoryDto(ApplicationStatusHistory h) {
        return new ApplicationStatusHistoryDto(
            h.getId(),
            h.getFromStatus(),
            h.getToStatus(),
            h.getChangedBy().getFullName(),
            h.getChangedBy().getRole(),
            h.getNote(),
            h.getChangedAt()
        );
    }
}
