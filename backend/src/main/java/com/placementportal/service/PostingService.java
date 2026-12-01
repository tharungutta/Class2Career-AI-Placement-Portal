package com.placementportal.service;

import com.placementportal.dto.*;
import com.placementportal.entity.*;
import com.placementportal.enums.ApplicationStatus;
import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.PostingType;
import com.placementportal.enums.Role;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ConflictException;
import com.placementportal.exception.ForbiddenException;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.*;
import com.placementportal.security.AuthenticatedUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class PostingService {

    private final JobPostingRepository jobPostingRepository;
    private final PostingSkillRepository postingSkillRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final ApplicationRepository applicationRepository;
    private final ApplicationStatusHistoryRepository historyRepository;
    private final UserRepository userRepository;
    private final SkillGapService skillGapService;
    private final PlacementPolicyService placementPolicyService;

    @org.springframework.beans.factory.annotation.Autowired
    public PostingService(
        JobPostingRepository jobPostingRepository,
        PostingSkillRepository postingSkillRepository,
        StudentProfileRepository studentProfileRepository,
        StudentSkillRepository studentSkillRepository,
        ApplicationRepository applicationRepository,
        ApplicationStatusHistoryRepository historyRepository,
        UserRepository userRepository,
        SkillGapService skillGapService,
        PlacementPolicyService placementPolicyService
    ) {
        this.jobPostingRepository = jobPostingRepository;
        this.postingSkillRepository = postingSkillRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.applicationRepository = applicationRepository;
        this.historyRepository = historyRepository;
        this.userRepository = userRepository;
        this.skillGapService = skillGapService;
        this.placementPolicyService = placementPolicyService;
    }

    public PostingService(
        JobPostingRepository jobPostingRepository,
        PostingSkillRepository postingSkillRepository,
        StudentProfileRepository studentProfileRepository,
        StudentSkillRepository studentSkillRepository,
        ApplicationRepository applicationRepository,
        ApplicationStatusHistoryRepository historyRepository,
        UserRepository userRepository,
        SkillGapService skillGapService
    ) {
        this(
            jobPostingRepository,
            postingSkillRepository,
            studentProfileRepository,
            studentSkillRepository,
            applicationRepository,
            historyRepository,
            userRepository,
            skillGapService,
            null
        );
    }

    @Transactional(readOnly = true)
    public List<PostingSummaryDto> listPublishedPostings(
        String keyword,
        PostingType type,
        String location,
        List<Long> skillIds,
        AuthenticatedUser principal
    ) {
        List<JobPosting> postings = jobPostingRepository
            .findByStatusOrderByPublishedAtDescCreatedAtDesc(PostingStatus.PUBLISHED);
        if (postings.isEmpty()) {
            return List.of();
        }

        List<Long> postingIds = postings.stream().map(JobPosting::getId).toList();
        Map<Long, List<Skill>> skillsByPosting = postingSkillRepository.findByPostingIdInWithSkill(postingIds)
            .stream()
            .collect(Collectors.groupingBy(
                ps -> ps.getPosting().getId(),
                Collectors.mapping(PostingSkill::getSkill, Collectors.toList())
            ));
        Map<Long, Long> applicantCounts = loadApplicantCounts(postingIds);

        StudentContext studentCtx = loadStudentContext(principal);
        Set<Long> appliedPostingIds = (principal != null && principal.getRole() == Role.STUDENT)
            ? new HashSet<>(applicationRepository.findAppliedPostingIdsByStudentId(principal.getId()))
            : Set.of();

        String normalizedKeyword = keyword != null ? keyword.trim().toLowerCase() : "";
        String normalizedLocation = location != null ? location.trim().toLowerCase() : "";
        Set<Long> filterSkillIds = (skillIds == null || skillIds.isEmpty())
            ? Set.of()
            : new HashSet<>(skillIds);

        return postings.stream()
            .filter(p -> !isExpired(p))
            .filter(p -> !appliedPostingIds.contains(p.getId()))
            .filter(p -> type == null || p.getPostingType() == type)
            .filter(p -> normalizedLocation.isEmpty() || p.getLocation().toLowerCase().contains(normalizedLocation))
            .filter(p -> normalizedKeyword.isEmpty()
                || p.getTitle().toLowerCase().contains(normalizedKeyword)
                || p.getCompanyName().toLowerCase().contains(normalizedKeyword)
                || p.getLocation().toLowerCase().contains(normalizedKeyword)
                || p.getDescription().toLowerCase().contains(normalizedKeyword))
            .filter(p -> {
                if (filterSkillIds.isEmpty()) {
                    return true;
                }
                Set<Long> reqIds = skillsByPosting.getOrDefault(p.getId(), List.of())
                    .stream().map(Skill::getId).collect(Collectors.toSet());
                return reqIds.containsAll(filterSkillIds);
            })
            .map(p -> {
                List<Skill> required = skillsByPosting.getOrDefault(p.getId(), List.of());
                SkillMatchDto skillMatch = studentCtx != null
                    ? skillGapService.computeSkillMatch(required, studentCtx.skillIds())
                    : null;
                EligibilityResultDto eligibility = studentCtx != null
                    ? skillGapService.evaluateEligibility(p, studentCtx.profile())
                    : null;
                return new PostingSummaryDto(
                    p.getId(),
                    p.getTitle(),
                    p.getCompanyName(),
                    p.getCompanyProfile() != null ? p.getCompanyProfile().getId() : null,
                    p.getPostingType(),
                    p.getLocation(),
                    p.getCompensation(),
                    p.getStatus(),
                    p.getMinCgpa(),
                    SkillGapService.parseDepartments(p.getEligibleDepartments()),
                    p.getEligibleGraduationYear(),
                    effectiveDeadline(p),
                    computeDaysRemaining(effectiveDeadline(p)),
                    required.stream().map(SkillService::toDto).toList(),
                    applicantCounts.getOrDefault(p.getId(), 0L),
                    p.getPublishedAt(),
                    p.getCreatedAt(),
                    skillMatch,
                    eligibility,
                    parseHiringRounds(p.getHiringRoundsJson())
                );
            })
            .toList();
    }

    @Transactional(readOnly = true)
    public PostingDetailDto getPostingDetail(Long postingId, AuthenticatedUser principal) {
        JobPosting posting = jobPostingRepository.findById(postingId)
            .orElseThrow(() -> new ResourceNotFoundException("Job posting not found"));

        if (posting.getStatus() != PostingStatus.PUBLISHED) {
            boolean isAdmin = principal != null && principal.getRole() == Role.ADMIN;
            boolean isOwner = principal != null
                && principal.getRole() == Role.RECRUITER
                && posting.getRecruiter().getId().equals(principal.getId());
            if (!isAdmin && !isOwner) {
                throw new ResourceNotFoundException("Job posting not found");
            }
        }

        List<Skill> required = postingSkillRepository.findByPostingIdWithSkill(posting.getId())
            .stream()
            .map(PostingSkill::getSkill)
            .toList();

        StudentContext studentCtx = loadStudentContext(principal);
        SkillMatchDto skillMatch = null;
        EligibilityResultDto eligibility = null;
        LearningRoadmapDto roadmap = null;
        boolean alreadyApplied = false;
        StudentApplicationDto myApplication = null;

        if (studentCtx != null) {
            skillMatch = skillGapService.computeSkillMatch(required, studentCtx.skillIds());
            eligibility = skillGapService.evaluateEligibility(posting, studentCtx.profile());
            roadmap = skillGapService.buildRoadmap(principal.getId(), posting.getId(), skillMatch.missingSkills());
            Optional<Application> existingApp = applicationRepository.findByStudentIdAndPostingId(principal.getId(), posting.getId());
            if (existingApp.isPresent()) {
                alreadyApplied = true;
                myApplication = ApplicationService.toStudentApplicationDto(
                    existingApp.get(),
                    historyRepository.findByApplicationIdWithActor(existingApp.get().getId())
                );
            }
        }

        CompanyProfile company = posting.getCompanyProfile();

        return new PostingDetailDto(
            posting.getId(),
            posting.getRecruiter().getId(),
            posting.getTitle(),
            posting.getCompanyName(),
            company != null ? company.getIndustry() : null,
            company != null ? company.getWebsite() : null,
            company != null ? company.getLocation() : null,
            company != null ? company.getDescription() : null,
            posting.getPostingType(),
            posting.getLocation(),
            posting.getCompensation(),
            posting.getDescription(),
            posting.getStatus(),
            posting.getMinCgpa(),
            SkillGapService.parseDepartments(posting.getEligibleDepartments()),
            posting.getEligibleGraduationYear(),
            effectiveDeadline(posting),
            computeDaysRemaining(effectiveDeadline(posting)),
            required.stream().map(SkillService::toDto).toList(),
            posting.getPublishedAt(),
            posting.getClosedAt(),
            posting.getCreatedAt(),
            skillMatch,
            eligibility,
            roadmap,
            alreadyApplied,
            myApplication,
            parseHiringRounds(posting.getHiringRoundsJson())
        );
    }

    @Transactional
    public StudentApplicationDto apply(Long postingId, Long studentId, ApplyRequest request) {
        JobPosting posting = jobPostingRepository.findById(postingId)
            .orElseThrow(() -> new ResourceNotFoundException("Job posting not found"));

        if (posting.getStatus() != PostingStatus.PUBLISHED) {
            throw new BadRequestException("Applications are only accepted for published openings");
        }

        if (isExpired(posting)) {
            throw new BadRequestException("The application deadline for this opening has already passed.");
        }

        if (applicationRepository.existsByStudentIdAndPostingId(studentId, postingId)) {
            throw new ConflictException("You have already applied to this opening");
        }

        StudentProfile profile = studentProfileRepository.findByUserId(studentId).orElse(null);
        boolean hasResume = profile != null && profile.getResumeData() != null && profile.getResumeData().length > 0;
        boolean atsEligible = hasResume
            && profile.getAtsScore() != null
            && profile.getAtsScore().compareTo(BigDecimal.valueOf(AtsAnalysisService.PASSING_ATS_THRESHOLD)) > 0;
        if (!hasResume) {
            throw new ForbiddenException("Upload your resume and score above 80% in the ATS Checker before applying.");
        }
        if (!atsEligible) {
            String scoreLabel = profile.getAtsScore() != null ? profile.getAtsScore() + "%" : "not yet audited";
            throw new ForbiddenException("An ATS score above 80% is required to apply (current: " + scoreLabel + "). Run the ATS Checker and address the suggested improvements.");
        }

        if (placementPolicyService != null) {
            placementPolicyService.assertStudentCanApply(studentId, posting);
        }

        User student = userRepository.findById(studentId)
            .orElseThrow(() -> new ResourceNotFoundException("Student account not found"));

        Application app = new Application();
        app.setPosting(posting);
        app.setStudent(student);
        app.setStatus(ApplicationStatus.APPLIED);
        app.setCoverNote(request != null && request.coverNote() != null && !request.coverNote().isBlank()
            ? request.coverNote().trim()
            : null);
        app = applicationRepository.save(app);

        ApplicationStatusHistory history = new ApplicationStatusHistory();
        history.setApplication(app);
        history.setFromStatus(null);
        history.setToStatus(ApplicationStatus.APPLIED);
        history.setChangedBy(student);
        history.setNote("Application submitted by candidate");
        history = historyRepository.save(history);

        return ApplicationService.toStudentApplicationDto(app, List.of(history));
    }

    private StudentContext loadStudentContext(AuthenticatedUser principal) {
        if (principal == null || principal.getRole() != Role.STUDENT) {
            return null;
        }
        StudentProfile profile = studentProfileRepository.findByUserId(principal.getId()).orElse(null);
        Set<Long> skillIds = profile == null
            ? Set.of()
            : studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
                .stream()
                .map(ss -> ss.getSkill().getId())
                .collect(Collectors.toSet());
        return new StudentContext(profile, skillIds);
    }

    private Map<Long, Long> loadApplicantCounts(List<Long> postingIds) {
        Map<Long, Long> counts = new HashMap<>();
        if (postingIds.isEmpty()) {
            return counts;
        }
        for (Object[] row : applicationRepository.countByPostingIds(postingIds)) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return counts;
    }

    @Transactional(readOnly = true)
    public List<PostingSummaryDto> listMissedOpportunities(AuthenticatedUser principal) {
        List<JobPosting> postings = jobPostingRepository
            .findByStatusOrderByPublishedAtDescCreatedAtDesc(PostingStatus.PUBLISHED);
        if (postings.isEmpty()) {
            return List.of();
        }

        Set<Long> appliedPostingIds = (principal != null && principal.getRole() == Role.STUDENT)
            ? new HashSet<>(applicationRepository.findAppliedPostingIdsByStudentId(principal.getId()))
            : Set.of();

        List<JobPosting> missed = postings.stream()
            .filter(PostingService::isExpired)
            .filter(p -> !appliedPostingIds.contains(p.getId()))
            .toList();
        if (missed.isEmpty()) {
            return List.of();
        }

        List<Long> postingIds = missed.stream().map(JobPosting::getId).toList();
        Map<Long, List<Skill>> skillsByPosting = postingSkillRepository.findByPostingIdInWithSkill(postingIds)
            .stream()
            .collect(Collectors.groupingBy(
                ps -> ps.getPosting().getId(),
                Collectors.mapping(PostingSkill::getSkill, Collectors.toList())
            ));
        Map<Long, Long> applicantCounts = loadApplicantCounts(postingIds);
        StudentContext studentCtx = loadStudentContext(principal);

        return missed.stream()
            .map(p -> {
                List<Skill> required = skillsByPosting.getOrDefault(p.getId(), List.of());
                SkillMatchDto skillMatch = studentCtx != null
                    ? skillGapService.computeSkillMatch(required, studentCtx.skillIds())
                    : null;
                EligibilityResultDto eligibility = studentCtx != null
                    ? skillGapService.evaluateEligibility(p, studentCtx.profile())
                    : null;
                LocalDate deadline = effectiveDeadline(p);
                return new PostingSummaryDto(
                    p.getId(),
                    p.getTitle(),
                    p.getCompanyName(),
                    p.getCompanyProfile() != null ? p.getCompanyProfile().getId() : null,
                    p.getPostingType(),
                    p.getLocation(),
                    p.getCompensation(),
                    p.getStatus(),
                    p.getMinCgpa(),
                    SkillGapService.parseDepartments(p.getEligibleDepartments()),
                    p.getEligibleGraduationYear(),
                    deadline,
                    computeDaysRemaining(deadline),
                    required.stream().map(SkillService::toDto).toList(),
                    applicantCounts.getOrDefault(p.getId(), 0L),
                    p.getPublishedAt(),
                    p.getCreatedAt(),
                    skillMatch,
                    eligibility,
                    parseHiringRounds(p.getHiringRoundsJson())
                );
            })
            .sorted((a, b) -> b.applicationDeadline().compareTo(a.applicationDeadline()))
            .toList();
    }

    private static final com.fasterxml.jackson.databind.ObjectMapper ROUNDS_MAPPER =
        new com.fasterxml.jackson.databind.ObjectMapper();

    public static List<String> parseHiringRounds(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        try {
            List<String> list = ROUNDS_MAPPER.readValue(
                raw,
                new com.fasterxml.jackson.core.type.TypeReference<List<String>>() {}
            );
            return list == null
                ? List.of()
                : list.stream().filter(s -> s != null && !s.isBlank()).map(String::trim).toList();
        } catch (Exception e) {
            return List.of();
        }
    }

    public static String serializeHiringRounds(List<String> rounds) {
        if (rounds == null || rounds.isEmpty()) {
            return null;
        }
        List<String> clean = rounds.stream()
            .filter(s -> s != null && !s.isBlank())
            .map(String::trim)
            .toList();
        if (clean.isEmpty()) {
            return null;
        }
        try {
            return ROUNDS_MAPPER.writeValueAsString(clean);
        } catch (Exception e) {
            return null;
        }
    }

    public static boolean isExpired(JobPosting posting) {
        return effectiveDeadline(posting).isBefore(LocalDate.now());
    }

    public static LocalDate effectiveDeadline(JobPosting posting) {
        if (posting.getApplicationDeadline() != null) {
            return posting.getApplicationDeadline();
        }
        long idMod = posting.getId() != null ? Math.abs(posting.getId()) % 4 : 0;
        int defaultDays = switch ((int) idMod) {
            case 0 -> 4;
            case 1 -> 21;
            case 2 -> 5;
            default -> 14;
        };
        return LocalDate.now().plusDays(defaultDays);
    }

    public static int computeDaysRemaining(LocalDate deadline) {
        long days = ChronoUnit.DAYS.between(LocalDate.now(), deadline);
        if (days < 0) {
            return (int) days;
        }
        return (int) Math.max(1, days);
    }

    private record StudentContext(StudentProfile profile, Set<Long> skillIds) {}
}
