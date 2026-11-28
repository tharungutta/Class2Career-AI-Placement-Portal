package com.placementportal.service;

import com.placementportal.dto.CreateDriveRequest;
import com.placementportal.dto.PlacementDriveDto;
import com.placementportal.entity.Application;
import com.placementportal.entity.JobPosting;
import com.placementportal.entity.PlacementDrive;
import com.placementportal.entity.User;
import com.placementportal.enums.PostingStatus;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ForbiddenException;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.ApplicationRepository;
import com.placementportal.repository.JobPostingRepository;
import com.placementportal.repository.PlacementDriveRepository;
import com.placementportal.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class DriveService {

    private static final DateTimeFormatter DRIVE_FMT =
        DateTimeFormatter.ofPattern("d MMM yyyy, hh:mm a").withZone(ZoneId.systemDefault());

    private final PlacementDriveRepository driveRepository;
    private final JobPostingRepository jobPostingRepository;
    private final UserRepository userRepository;
    private final ApplicationRepository applicationRepository;
    private final NotificationService notificationService;

    public DriveService(
        PlacementDriveRepository driveRepository,
        JobPostingRepository jobPostingRepository,
        UserRepository userRepository,
        ApplicationRepository applicationRepository,
        NotificationService notificationService
    ) {
        this.driveRepository = driveRepository;
        this.jobPostingRepository = jobPostingRepository;
        this.userRepository = userRepository;
        this.applicationRepository = applicationRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<PlacementDriveDto> listUpcomingDrives() {
        return driveRepository.findAllWithPostingOrderByDriveDateAsc()
            .stream()
            .filter(drive -> drive.getPosting().getStatus() == PostingStatus.PUBLISHED)
            .map(DriveService::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<PlacementDriveDto> listRecruiterDrives(Long recruiterId) {
        return driveRepository.findByRecruiterIdWithPosting(recruiterId)
            .stream()
            .map(DriveService::toDto)
            .toList();
    }

    @Transactional
    public PlacementDriveDto createDrive(Long recruiterId, CreateDriveRequest request) {
        JobPosting posting = jobPostingRepository.findById(request.postingId())
            .orElseThrow(() -> new ResourceNotFoundException("Job posting not found"));
        if (!posting.getRecruiter().getId().equals(recruiterId)) {
            throw new ForbiddenException("You can only schedule placement drives for your own postings");
        }
        if (posting.getStatus() != PostingStatus.PUBLISHED) {
            throw new BadRequestException("Publish the posting before scheduling a placement drive");
        }

        User recruiter = userRepository.findById(recruiterId)
            .orElseThrow(() -> new ResourceNotFoundException("Recruiter account not found"));

        PlacementDrive drive = new PlacementDrive();
        drive.setPosting(posting);
        drive.setRecruiter(recruiter);
        drive.setTitle(request.title().trim());
        drive.setDriveDate(request.driveDate());
        drive.setLocationOrMode(request.locationOrMode().trim());
        drive.setInstructions(request.instructions() != null && !request.instructions().isBlank()
            ? request.instructions().trim()
            : null);

        drive = driveRepository.save(drive);
        for (Application application : applicationRepository.findByPostingIdWithStudent(posting.getId())) {
            notificationService.createNotification(
                application.getStudent(),
                "DRIVE_SCHEDULED",
                posting.getCompanyName() + " scheduled: " + drive.getTitle(),
                posting.getTitle() + " round on " + DRIVE_FMT.format(drive.getDriveDate()) + " at " + drive.getLocationOrMode() + ".",
                "/drives"
            );
        }
        return toDto(drive);
    }

    @Transactional
    public void deleteDrive(Long recruiterId, Long driveId) {
        PlacementDrive drive = driveRepository.findById(driveId)
            .orElseThrow(() -> new ResourceNotFoundException("Placement drive not found"));
        if (!drive.getRecruiter().getId().equals(recruiterId)) {
            throw new ForbiddenException("You can only remove your own placement drives");
        }
        driveRepository.delete(drive);
    }

    public static PlacementDriveDto toDto(PlacementDrive drive) {
        JobPosting posting = drive.getPosting();
        return new PlacementDriveDto(
            drive.getId(),
            posting.getId(),
            posting.getTitle(),
            posting.getCompanyName(),
            posting.getPostingType(),
            drive.getRecruiter().getId(),
            drive.getTitle(),
            drive.getDriveDate(),
            drive.getLocationOrMode(),
            drive.getInstructions()
        );
    }
}
