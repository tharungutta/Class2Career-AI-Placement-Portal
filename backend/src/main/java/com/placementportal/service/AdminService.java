package com.placementportal.service;

import com.placementportal.dto.AdminDashboardDto;
import com.placementportal.dto.CommonMissingSkillDto;
import com.placementportal.entity.*;
import com.placementportal.enums.ApplicationStatus;
import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.PostingType;
import com.placementportal.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final JobPostingRepository jobPostingRepository;
    private final ApplicationRepository applicationRepository;
    private final PostingSkillRepository postingSkillRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final PlacementDriveRepository placementDriveRepository;

    public AdminService(
        JobPostingRepository jobPostingRepository,
        ApplicationRepository applicationRepository,
        PostingSkillRepository postingSkillRepository,
        StudentSkillRepository studentSkillRepository,
        PlacementDriveRepository placementDriveRepository
    ) {
        this.jobPostingRepository = jobPostingRepository;
        this.applicationRepository = applicationRepository;
        this.postingSkillRepository = postingSkillRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.placementDriveRepository = placementDriveRepository;
    }

    @Transactional(readOnly = true)
    public AdminDashboardDto getDashboard() {
        List<JobPosting> allPostings = jobPostingRepository.findAll();
        long publishedOpenings = allPostings.stream().filter(p -> p.getStatus() == PostingStatus.PUBLISHED).count();
        long jobCount = allPostings.stream()
            .filter(p -> p.getStatus() == PostingStatus.PUBLISHED && p.getPostingType() == PostingType.JOB)
            .count();
        long internshipCount = allPostings.stream()
            .filter(p -> p.getStatus() == PostingStatus.PUBLISHED && p.getPostingType() == PostingType.INTERNSHIP)
            .count();

        long totalApplications = applicationRepository.count();
        long appliedCount = applicationRepository.countByStatus(ApplicationStatus.APPLIED);
        long shortlistedCount = applicationRepository.countByStatus(ApplicationStatus.SHORTLISTED);
        long selectedCount = applicationRepository.countByStatus(ApplicationStatus.SELECTED);
        long rejectedCount = applicationRepository.countByStatus(ApplicationStatus.REJECTED);
        long upcomingDrivesCount = placementDriveRepository.findUpcomingWithPosting(Instant.now()).size();

        List<CommonMissingSkillDto> commonMissingSkills = computeCommonMissingSkills();

        return new AdminDashboardDto(
            publishedOpenings,
            allPostings.size(),
            totalApplications,
            appliedCount,
            shortlistedCount,
            selectedCount,
            rejectedCount,
            upcomingDrivesCount,
            jobCount,
            internshipCount,
            commonMissingSkills
        );
    }

    private List<CommonMissingSkillDto> computeCommonMissingSkills() {
        List<Application> publishedApplications = applicationRepository
            .findByPostingStatusWithPostingAndStudent(PostingStatus.PUBLISHED);
        if (publishedApplications.isEmpty()) {
            return List.of();
        }

        List<Long> postingIds = publishedApplications.stream()
            .map(a -> a.getPosting().getId())
            .distinct()
            .toList();
        List<Long> studentIds = publishedApplications.stream()
            .map(a -> a.getStudent().getId())
            .distinct()
            .toList();

        Map<Long, List<Skill>> requiredByPosting = postingSkillRepository.findByPostingIdInWithSkill(postingIds)
            .stream()
            .collect(Collectors.groupingBy(
                ps -> ps.getPosting().getId(),
                Collectors.mapping(PostingSkill::getSkill, Collectors.toList())
            ));

        Map<Long, Set<Long>> studentSkillsByUser = studentSkillRepository.findByStudentUserIdInWithSkill(studentIds)
            .stream()
            .collect(Collectors.groupingBy(
                ss -> ss.getStudentProfile().getUser().getId(),
                Collectors.mapping(ss -> ss.getSkill().getId(), Collectors.toSet())
            ));

        Map<Long, Skill> skillCatalog = new HashMap<>();
        Map<Long, Long> missingCountBySkillId = new HashMap<>();

        for (Application app : publishedApplications) {
            List<Skill> required = requiredByPosting.getOrDefault(app.getPosting().getId(), List.of());
            Set<Long> studentSkills = studentSkillsByUser.getOrDefault(app.getStudent().getId(), Set.of());
            Set<Long> countedForThisApplication = new HashSet<>();

            for (Skill skill : required) {
                if (!studentSkills.contains(skill.getId()) && countedForThisApplication.add(skill.getId())) {
                    skillCatalog.putIfAbsent(skill.getId(), skill);
                    missingCountBySkillId.merge(skill.getId(), 1L, Long::sum);
                }
            }
        }

        return missingCountBySkillId.entrySet().stream()
            .map(e -> {
                Skill s = skillCatalog.get(e.getKey());
                return new CommonMissingSkillDto(s.getId(), s.getName(), s.getCategory(), e.getValue());
            })
            .sorted((a, b) -> {
                int cmp = Long.compare(b.missingApplicationCount(), a.missingApplicationCount());
                return cmp != 0 ? cmp : a.skillName().compareToIgnoreCase(b.skillName());
            })
            .limit(10)
            .toList();
    }
}
