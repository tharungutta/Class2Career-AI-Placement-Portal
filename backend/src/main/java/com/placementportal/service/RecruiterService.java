package com.placementportal.service;

import com.placementportal.dto.*;
import com.placementportal.entity.*;
import com.placementportal.enums.ApplicationStatus;
import com.placementportal.enums.PostingStatus;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ForbiddenException;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecruiterService {

    private final UserRepository userRepository;
    private final CompanyProfileRepository companyProfileRepository;
    private final JobPostingRepository jobPostingRepository;
    private final PostingSkillRepository postingSkillRepository;
    private final SkillRepository skillRepository;
    private final ApplicationRepository applicationRepository;
    private final ApplicationStatusHistoryRepository historyRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final SkillGapService skillGapService;
    private final NotificationService notificationService;

    public RecruiterService(
        UserRepository userRepository,
        CompanyProfileRepository companyProfileRepository,
        JobPostingRepository jobPostingRepository,
        PostingSkillRepository postingSkillRepository,
        SkillRepository skillRepository,
        ApplicationRepository applicationRepository,
        ApplicationStatusHistoryRepository historyRepository,
        StudentProfileRepository studentProfileRepository,
        StudentSkillRepository studentSkillRepository,
        SkillGapService skillGapService,
        NotificationService notificationService
    ) {
        this.userRepository = userRepository;
        this.companyProfileRepository = companyProfileRepository;
        this.jobPostingRepository = jobPostingRepository;
        this.postingSkillRepository = postingSkillRepository;
        this.skillRepository = skillRepository;
        this.applicationRepository = applicationRepository;
        this.historyRepository = historyRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.skillGapService = skillGapService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public CompanyProfileDto getCompanyProfile(Long recruiterId) {
        User recruiter = userRepository.findById(recruiterId)
            .orElseThrow(() -> new ResourceNotFoundException("Recruiter account not found"));
        CompanyProfile company = companyProfileRepository.findByRecruiterId(recruiterId)
            .orElseGet(() -> {
                CompanyProfile temp = new CompanyProfile();
                temp.setRecruiter(recruiter);
                temp.setCompanyName(recruiter.getFullName() + " Recruiting");
                temp.setContactEmail(recruiter.getEmail());
                return temp;
            });
        long publishedCount = company.getId() == null
            ? 0
            : jobPostingRepository.countByCompanyProfileIdAndStatus(company.getId(), PostingStatus.PUBLISHED);
        return toCompanyDto(company, publishedCount, List.of());
    }

    @Transactional
    public CompanyProfileDto updateCompanyProfile(Long recruiterId, UpdateCompanyProfileRequest request) {
        User recruiter = userRepository.findById(recruiterId)
            .orElseThrow(() -> new ResourceNotFoundException("Recruiter account not found"));
        CompanyProfile company = companyProfileRepository.findByRecruiterId(recruiterId)
            .orElseGet(() -> {
                CompanyProfile created = new CompanyProfile();
                created.setRecruiter(recruiter);
                return created;
            });

        company.setCompanyName(request.companyName().trim());
        company.setIndustry(trimOrNull(request.industry()));
        company.setWebsite(trimOrNull(request.website()));
        company.setLocation(trimOrNull(request.location()));
        company.setDescription(trimOrNull(request.description()));
        company.setContactEmail(trimOrNull(request.contactEmail()));
        company = companyProfileRepository.save(company);

        long publishedCount = jobPostingRepository.countByCompanyProfileIdAndStatus(company.getId(), PostingStatus.PUBLISHED);
        return toCompanyDto(company, publishedCount, List.of());
    }

    @Transactional(readOnly = true)
    public List<PostingSummaryDto> listOwnedPostings(Long recruiterId) {
        List<JobPosting> postings = jobPostingRepository.findByRecruiterIdOrderByCreatedAtDesc(recruiterId);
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
        Map<Long, Long> counts = loadApplicantCounts(postingIds);

        return postings.stream()
            .map(p -> toSummaryDto(
                p,
                skillsByPosting.getOrDefault(p.getId(), List.of()),
                counts.getOrDefault(p.getId(), 0L)
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<RecruiterPostingAnalyticsDto> getPostingAnalytics(Long recruiterId) {
        List<JobPosting> postings = jobPostingRepository.findByRecruiterIdOrderByCreatedAtDesc(recruiterId);
        if (postings.isEmpty()) {
            return List.of();
        }
        List<Long> postingIds = postings.stream().map(JobPosting::getId).toList();
        Map<Long, List<Skill>> requiredByPosting = postingSkillRepository.findByPostingIdInWithSkill(postingIds).stream()
            .collect(Collectors.groupingBy(
                ps -> ps.getPosting().getId(),
                Collectors.mapping(PostingSkill::getSkill, Collectors.toList())
            ));

        List<RecruiterPostingAnalyticsDto> result = new ArrayList<>();
        for (JobPosting posting : postings) {
            List<Application> apps = applicationRepository.findByPostingIdWithStudent(posting.getId());
            if (apps.isEmpty()) {
                result.add(new RecruiterPostingAnalyticsDto(
                    posting.getId(),
                    posting.getTitle(),
                    posting.getPostingType(),
                    posting.getStatus(),
                    0, 0, 0, 0, 0, 0.0, 0, 0.0
                ));
                continue;
            }
            List<Long> stuIds = apps.stream().map(a -> a.getStudent().getId()).distinct().toList();
            Map<Long, StudentProfile> profiles = studentProfileRepository.findByUserIdIn(stuIds).stream()
                .collect(Collectors.toMap(sp -> sp.getUser().getId(), sp -> sp));
            Map<Long, Set<Long>> studentSkills = studentSkillRepository.findByStudentUserIdInWithSkill(stuIds).stream()
                .collect(Collectors.groupingBy(
                    ss -> ss.getStudentProfile().getUser().getId(),
                    Collectors.mapping(ss -> ss.getSkill().getId(), Collectors.toSet())
                ));
            List<Skill> reqSkills = requiredByPosting.getOrDefault(posting.getId(), List.of());

            long applied = 0, shortlisted = 0, selected = 0, rejected = 0, eligible = 0;
            double matchSum = 0.0;
            int matchCount = 0;

            for (Application a : apps) {
                switch (a.getStatus()) {
                    case APPLIED -> applied++;
                    case SHORTLISTED -> shortlisted++;
                    case SELECTED -> selected++;
                    case REJECTED -> rejected++;
                }
                Long sid = a.getStudent().getId();
                StudentProfile prof = profiles.get(sid);
                if (skillGapService.evaluateEligibility(posting, prof).eligible()) {
                    eligible++;
                }
                SkillMatchDto sm = skillGapService.computeSkillMatch(reqSkills, studentSkills.getOrDefault(sid, Set.of()));
                if (sm.matchPercentage() != null) {
                    matchSum += sm.matchPercentage();
                    matchCount++;
                }
            }
            long total = apps.size();
            double avgMatch = matchCount == 0 ? 100.0 : Math.round((matchSum / matchCount) * 10.0) / 10.0;
            double eligPct = Math.round(((eligible * 100.0) / total) * 10.0) / 10.0;
            result.add(new RecruiterPostingAnalyticsDto(
                posting.getId(),
                posting.getTitle(),
                posting.getPostingType(),
                posting.getStatus(),
                total,
                applied,
                shortlisted,
                selected,
                rejected,
                avgMatch,
                eligible,
                eligPct
            ));
        }
        return result;
    }

    @Transactional
    public PostingSummaryDto createPosting(Long recruiterId, PostingUpsertRequest request) {
        User recruiter = userRepository.findById(recruiterId)
            .orElseThrow(() -> new ResourceNotFoundException("Recruiter account not found"));
        CompanyProfile company = companyProfileRepository.findByRecruiterId(recruiterId)
            .orElseGet(() -> {
                CompanyProfile created = new CompanyProfile();
                created.setRecruiter(recruiter);
                created.setCompanyName(request.companyName() != null && !request.companyName().isBlank()
                    ? request.companyName().trim()
                    : recruiter.getFullName() + " Labs");
                created.setContactEmail(recruiter.getEmail());
                return companyProfileRepository.save(created);
            });

        JobPosting posting = new JobPosting();
        posting.setRecruiter(recruiter);
        posting.setCompanyProfile(company);
        applyPostingFields(posting, request, company);

        if (request.publishImmediately()) {
            if (!company.isVerified()) {
                throw new ForbiddenException("Your recruiter account is pending Admin verification before postings can be published publicly.");
            }
            posting.setStatus(PostingStatus.PUBLISHED);
            posting.setPublishedAt(Instant.now());
        } else {
            posting.setStatus(PostingStatus.DRAFT);
        }

        posting = jobPostingRepository.save(posting);
        List<Skill> skills = replacePostingSkills(posting, request.requiredSkillIds());
        return toSummaryDto(posting, skills, 0L);
    }

    @Transactional
    public PostingSummaryDto updatePosting(Long recruiterId, Long postingId, PostingUpsertRequest request) {
        JobPosting posting = loadOwnedPosting(recruiterId, postingId);
        CompanyProfile company = companyProfileRepository.findByRecruiterId(recruiterId).orElse(posting.getCompanyProfile());
        applyPostingFields(posting, request, company);

        if (request.publishImmediately() && posting.getStatus() == PostingStatus.DRAFT) {
            posting.setStatus(PostingStatus.PUBLISHED);
            posting.setPublishedAt(Instant.now());
        }

        posting = jobPostingRepository.save(posting);
        List<Skill> skills = replacePostingSkills(posting, request.requiredSkillIds());
        long count = applicationRepository.countByPostingId(postingId);
        return toSummaryDto(posting, skills, count);
    }

    @Transactional
    public PostingSummaryDto publishPosting(Long recruiterId, Long postingId) {
        JobPosting posting = loadOwnedPosting(recruiterId, postingId);
        CompanyProfile company = posting.getCompanyProfile();
        if (company != null && !company.isVerified()) {
            throw new ForbiddenException("Your recruiter account is pending Admin verification before postings can be published publicly.");
        }
        posting.setStatus(PostingStatus.PUBLISHED);
        if (posting.getPublishedAt() == null) {
            posting.setPublishedAt(Instant.now());
        }
        posting.setClosedAt(null);
        posting = jobPostingRepository.save(posting);
        List<Skill> skills = postingSkillRepository.findByPostingIdWithSkill(postingId)
            .stream().map(PostingSkill::getSkill).toList();
        return toSummaryDto(posting, skills, applicationRepository.countByPostingId(postingId));
    }

    @Transactional
    public PostingSummaryDto clonePosting(Long recruiterId, Long postingId) {
        JobPosting source = loadOwnedPosting(recruiterId, postingId);
        List<Skill> sourceSkills = postingSkillRepository.findByPostingIdWithSkill(postingId)
            .stream().map(PostingSkill::getSkill).toList();

        JobPosting copy = new JobPosting();
        copy.setRecruiter(source.getRecruiter());
        copy.setCompanyProfile(source.getCompanyProfile());
        copy.setCompanyName(source.getCompanyName());
        String baseTitle = source.getTitle().endsWith(" (Copy)")
            ? source.getTitle()
            : source.getTitle() + " (Copy)";
        copy.setTitle(baseTitle.length() > 160 ? baseTitle.substring(0, 160) : baseTitle);
        copy.setPostingType(source.getPostingType());
        copy.setLocation(source.getLocation());
        copy.setCompensation(source.getCompensation());
        copy.setDescription(source.getDescription());
        copy.setMinCgpa(source.getMinCgpa());
        copy.setEligibleDepartments(source.getEligibleDepartments());
        copy.setEligibleGraduationYear(source.getEligibleGraduationYear());
        copy.setApplicationDeadline(java.time.LocalDate.now().plusDays(14));
        copy.setHiringRoundsJson(source.getHiringRoundsJson());
        copy.setStatus(PostingStatus.DRAFT);
        copy = jobPostingRepository.save(copy);

        for (Skill skill : sourceSkills) {
            PostingSkill ps = new PostingSkill();
            ps.setPosting(copy);
            ps.setSkill(skill);
            postingSkillRepository.save(ps);
        }
        return toSummaryDto(copy, sourceSkills, 0L);
    }

    @Transactional
    public PostingSummaryDto closePosting(Long recruiterId, Long postingId) {
        JobPosting posting = loadOwnedPosting(recruiterId, postingId);
        posting.setStatus(PostingStatus.CLOSED);
        posting.setClosedAt(Instant.now());
        posting = jobPostingRepository.save(posting);
        List<Skill> skills = postingSkillRepository.findByPostingIdWithSkill(postingId)
            .stream().map(PostingSkill::getSkill).toList();
        return toSummaryDto(posting, skills, applicationRepository.countByPostingId(postingId));
    }

    @Transactional(readOnly = true)
    public List<RecruiterApplicantDto> listApplicants(Long recruiterId, Long postingId) {
        JobPosting posting = loadOwnedPosting(recruiterId, postingId);
        List<Skill> requiredSkills = postingSkillRepository.findByPostingIdWithSkill(postingId)
            .stream().map(PostingSkill::getSkill).toList();

        List<Application> applications = applicationRepository.findByPostingIdWithStudent(postingId);
        if (applications.isEmpty()) {
            return List.of();
        }

        List<Long> studentIds = applications.stream().map(a -> a.getStudent().getId()).toList();
        Map<Long, StudentProfile> profilesByStudentId = studentProfileRepository.findByUserIdIn(studentIds)
            .stream()
            .collect(Collectors.toMap(sp -> sp.getUser().getId(), sp -> sp));

        Map<Long, List<Skill>> skillsByStudentId = studentSkillRepository.findByStudentUserIdInWithSkill(studentIds)
            .stream()
            .collect(Collectors.groupingBy(
                ss -> ss.getStudentProfile().getUser().getId(),
                Collectors.mapping(StudentSkill::getSkill, Collectors.toList())
            ));

        List<Long> appIds = applications.stream().map(Application::getId).toList();
        Map<Long, List<ApplicationStatusHistory>> historyByApp = historyRepository
            .findByApplicationIdInWithActor(appIds)
            .stream()
            .collect(Collectors.groupingBy(h -> h.getApplication().getId()));

        return applications.stream()
            .map(app -> {
                Long studentId = app.getStudent().getId();
                StudentProfile profile = profilesByStudentId.get(studentId);
                List<Skill> studentSkills = skillsByStudentId.getOrDefault(studentId, List.of());
                Set<Long> studentSkillIds = studentSkills.stream().map(Skill::getId).collect(Collectors.toSet());

                SkillMatchDto skillMatch = skillGapService.computeSkillMatch(requiredSkills, studentSkillIds);
                EligibilityResultDto eligibility = skillGapService.evaluateEligibility(posting, profile);
                List<ApplicationStatusHistoryDto> history = historyByApp.getOrDefault(app.getId(), List.of())
                    .stream().map(ApplicationService::toHistoryDto).toList();

                boolean hasPhoto = profile != null && profile.getPhotoData() != null && profile.getPhotoData().length > 0;
                boolean hasResume = profile != null && profile.getResumeData() != null && profile.getResumeData().length > 0;

                return new RecruiterApplicantDto(
                    app.getId(),
                    studentId,
                    app.getStudent().getFullName(),
                    app.getStudent().getEmail(),
                    profile != null ? profile.getDepartment() : null,
                    profile != null ? profile.getGraduationYear() : null,
                    profile != null ? profile.getCgpa() : null,
                    profile != null ? profile.getAtsScore() : null,
                    hasPhoto,
                    hasPhoto ? "/api/students/" + studentId + "/photo?v=" + profile.getUpdatedAt().toEpochMilli() : null,
                    hasResume,
                    profile != null ? profile.getResumeFilename() : null,
                    hasResume ? "/api/students/" + studentId + "/resume" : null,
                    studentSkills.stream().map(SkillService::toDto).toList(),
                    app.getStatus(),
                    app.getCoverNote(),
                    app.getDsaScore(),
                    app.getSystemDesignScore(),
                    app.getHrScore(),
                    app.getEvaluationSummary(),
                    app.getAppliedAt(),
                    app.getUpdatedAt(),
                    skillMatch,
                    eligibility,
                    history,
                    PostingService.parseHiringRounds(posting.getHiringRoundsJson()),
                    app.getCurrentRoundIndex()
                );
            })
            .toList();
    }

    @Transactional
    public RecruiterApplicantDto updateApplicationStatus(
        Long recruiterId,
        Long applicationId,
        UpdateApplicationStatusRequest request
    ) {
        Application app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found"));

        JobPosting posting = app.getPosting();
        if (!posting.getRecruiter().getId().equals(recruiterId)) {
            throw new ForbiddenException("You do not have permission to update applicants for another recruiter's posting");
        }

        ApplicationStatus current = app.getStatus();
        ApplicationStatus target = request.status();
        int currentRound = app.getCurrentRoundIndex();
        Integer requestedRound = request.currentRoundIndex();
        validateTransition(current, target, currentRound, requestedRound);

        User actor = userRepository.findById(recruiterId)
            .orElseThrow(() -> new ResourceNotFoundException("Recruiter account not found"));

        List<String> rounds = PostingService.parseHiringRounds(posting.getHiringRoundsJson());
        if (requestedRound != null && requestedRound >= 0) {
            app.setCurrentRoundIndex(rounds.isEmpty() ? requestedRound : Math.min(requestedRound, rounds.size() - 1));
        } else if (target == ApplicationStatus.SHORTLISTED && current == ApplicationStatus.APPLIED && currentRound == 0) {
            app.setCurrentRoundIndex(rounds.size() > 1 ? 1 : 0);
        } else if (target == ApplicationStatus.SELECTED && !rounds.isEmpty()) {
            app.setCurrentRoundIndex(rounds.size() - 1);
        }

        app.setStatus(target);
        app = applicationRepository.save(app);

        ApplicationStatusHistory history = new ApplicationStatusHistory();
        history.setApplication(app);
        history.setFromStatus(current);
        history.setToStatus(target);
        history.setChangedBy(actor);
        history.setNote(trimOrNull(request.note()));
        historyRepository.save(history);

        String noteSuffix = trimOrNull(request.note()) != null ? " — " + trimOrNull(request.note()) : "";
        notificationService.createNotification(
            app.getStudent(),
            "APPLICATION_STATUS",
            posting.getCompanyName() + ": Application " + target.name().toLowerCase(),
            "Your application for " + posting.getTitle() + " moved from " + current.name() + " to " + target.name() + noteSuffix + ".",
            "/student/applications"
        );

        Long studentId = app.getStudent().getId();
        StudentProfile profile = studentProfileRepository.findByUserId(studentId).orElse(null);
        List<Skill> studentSkills = profile == null
            ? List.of()
            : studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
                .stream().map(StudentSkill::getSkill).toList();
        Set<Long> studentSkillIds = studentSkills.stream().map(Skill::getId).collect(Collectors.toSet());
        List<Skill> requiredSkills = postingSkillRepository.findByPostingIdWithSkill(posting.getId())
            .stream().map(PostingSkill::getSkill).toList();

        List<ApplicationStatusHistoryDto> fullHistory = historyRepository
            .findByApplicationIdWithActor(app.getId())
            .stream().map(ApplicationService::toHistoryDto).toList();

        boolean hasPhoto = profile != null && profile.getPhotoData() != null && profile.getPhotoData().length > 0;
        boolean hasResume = profile != null && profile.getResumeData() != null && profile.getResumeData().length > 0;

        return new RecruiterApplicantDto(
            app.getId(),
            studentId,
            app.getStudent().getFullName(),
            app.getStudent().getEmail(),
            profile != null ? profile.getDepartment() : null,
            profile != null ? profile.getGraduationYear() : null,
            profile != null ? profile.getCgpa() : null,
            profile != null ? profile.getAtsScore() : null,
            hasPhoto,
            hasPhoto ? "/api/students/" + studentId + "/photo?v=" + profile.getUpdatedAt().toEpochMilli() : null,
            hasResume,
            profile != null ? profile.getResumeFilename() : null,
            hasResume ? "/api/students/" + studentId + "/resume" : null,
            studentSkills.stream().map(SkillService::toDto).toList(),
            app.getStatus(),
            app.getCoverNote(),
            app.getDsaScore(),
            app.getSystemDesignScore(),
            app.getHrScore(),
            app.getEvaluationSummary(),
            app.getAppliedAt(),
            app.getUpdatedAt(),
            skillGapService.computeSkillMatch(requiredSkills, studentSkillIds),
            skillGapService.evaluateEligibility(posting, profile),
            fullHistory,
            PostingService.parseHiringRounds(posting.getHiringRoundsJson()),
            app.getCurrentRoundIndex()
        );
    }

    @Transactional
    public RecruiterApplicantDto saveEvaluation(
        Long recruiterId,
        Long applicationId,
        SaveApplicationEvaluationRequest request
    ) {
        Application app = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        JobPosting posting = app.getPosting();
        if (!posting.getRecruiter().getId().equals(recruiterId)) {
            throw new ForbiddenException("You do not have permission to evaluate applicants for another recruiter's posting");
        }
        app.setDsaScore(request.dsaScore());
        app.setSystemDesignScore(request.systemDesignScore());
        app.setHrScore(request.hrScore());
        app.setEvaluationSummary(trimOrNull(request.evaluationSummary()));
        app = applicationRepository.save(app);

        Long studentId = app.getStudent().getId();
        StudentProfile profile = studentProfileRepository.findByUserId(studentId).orElse(null);
        List<Skill> studentSkills = profile == null
            ? List.of()
            : studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
                .stream().map(StudentSkill::getSkill).toList();
        Set<Long> studentSkillIds = studentSkills.stream().map(Skill::getId).collect(Collectors.toSet());
        List<Skill> requiredSkills = postingSkillRepository.findByPostingIdWithSkill(posting.getId())
            .stream().map(PostingSkill::getSkill).toList();
        List<ApplicationStatusHistoryDto> fullHistory = historyRepository
            .findByApplicationIdWithActor(app.getId())
            .stream().map(ApplicationService::toHistoryDto).toList();

        boolean hasPhoto = profile != null && profile.getPhotoData() != null && profile.getPhotoData().length > 0;
        boolean hasResume = profile != null && profile.getResumeData() != null && profile.getResumeData().length > 0;

        return new RecruiterApplicantDto(
            app.getId(),
            studentId,
            app.getStudent().getFullName(),
            app.getStudent().getEmail(),
            profile != null ? profile.getDepartment() : null,
            profile != null ? profile.getGraduationYear() : null,
            profile != null ? profile.getCgpa() : null,
            profile != null ? profile.getAtsScore() : null,
            hasPhoto,
            hasPhoto ? "/api/students/" + studentId + "/photo?v=" + profile.getUpdatedAt().toEpochMilli() : null,
            hasResume,
            profile != null ? profile.getResumeFilename() : null,
            hasResume ? "/api/students/" + studentId + "/resume" : null,
            studentSkills.stream().map(SkillService::toDto).toList(),
            app.getStatus(),
            app.getCoverNote(),
            app.getDsaScore(),
            app.getSystemDesignScore(),
            app.getHrScore(),
            app.getEvaluationSummary(),
            app.getAppliedAt(),
            app.getUpdatedAt(),
            skillGapService.computeSkillMatch(requiredSkills, studentSkillIds),
            skillGapService.evaluateEligibility(posting, profile),
            fullHistory,
            PostingService.parseHiringRounds(posting.getHiringRoundsJson()),
            app.getCurrentRoundIndex()
        );
    }

    private JobPosting loadOwnedPosting(Long recruiterId, Long postingId) {
        JobPosting posting = jobPostingRepository.findById(postingId)
            .orElseThrow(() -> new ResourceNotFoundException("Job posting not found"));
        if (!posting.getRecruiter().getId().equals(recruiterId)) {
            throw new ForbiddenException("You do not have permission to manage another recruiter's posting");
        }
        return posting;
    }

    private void validateTransition(
        ApplicationStatus current,
        ApplicationStatus target,
        int currentRound,
        Integer requestedRound
    ) {
        boolean advancingRound = current == ApplicationStatus.SHORTLISTED
            && target == ApplicationStatus.SHORTLISTED
            && requestedRound != null
            && requestedRound != currentRound;
        boolean valid = advancingRound || switch (current) {
            case APPLIED -> target == ApplicationStatus.SHORTLISTED || target == ApplicationStatus.REJECTED;
            case SHORTLISTED -> target == ApplicationStatus.SELECTED || target == ApplicationStatus.REJECTED;
            case SELECTED, REJECTED -> false;
        };
        if (!valid) {
            throw new BadRequestException("Invalid status transition from " + current + " to " + target);
        }
    }

    private void applyPostingFields(JobPosting posting, PostingUpsertRequest request, CompanyProfile company) {
        posting.setTitle(request.title().trim());
        String effectiveCompanyName = (request.companyName() != null && !request.companyName().isBlank())
            ? request.companyName().trim()
            : (company != null ? company.getCompanyName() : "Partner Company");
        posting.setCompanyName(effectiveCompanyName);
        posting.setCompanyProfile(company);
        posting.setPostingType(request.postingType());
        posting.setLocation(request.location().trim());
        posting.setCompensation(trimOrNull(request.compensation()));
        posting.setDescription(request.description().trim());
        posting.setMinCgpa(request.minCgpa());
        posting.setEligibleDepartments(formatDepartments(request.eligibleDepartments()));
        posting.setEligibleGraduationYear(request.eligibleGraduationYear());
        posting.setApplicationDeadline(request.applicationDeadline());
        posting.setHiringRoundsJson(PostingService.serializeHiringRounds(request.hiringRounds()));
    }

    private List<Skill> replacePostingSkills(JobPosting posting, List<Long> skillIds) {
        List<Long> uniqueIds = skillIds == null ? List.of() : skillIds.stream().distinct().toList();
        List<Skill> skills = uniqueIds.isEmpty() ? List.of() : skillRepository.findByIdIn(uniqueIds);
        if (skills.size() != uniqueIds.size()) {
            throw new BadRequestException("One or more selected required skills do not exist");
        }
        postingSkillRepository.deleteByPostingId(posting.getId());
        postingSkillRepository.flush();
        for (Skill skill : skills) {
            PostingSkill ps = new PostingSkill();
            ps.setPosting(posting);
            ps.setSkill(skill);
            postingSkillRepository.save(ps);
        }
        return skills;
    }

    private Map<Long, Long> loadApplicantCounts(List<Long> postingIds) {
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : applicationRepository.countByPostingIds(postingIds)) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return counts;
    }

    private PostingSummaryDto toSummaryDto(JobPosting p, List<Skill> skills, long applicantCount) {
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
            PostingService.effectiveDeadline(p),
            PostingService.computeDaysRemaining(PostingService.effectiveDeadline(p)),
            skills.stream().map(SkillService::toDto).toList(),
            applicantCount,
            p.getPublishedAt(),
            p.getCreatedAt(),
            null,
            null,
            PostingService.parseHiringRounds(p.getHiringRoundsJson())
        );
    }

    public static CompanyProfileDto toCompanyDto(
        CompanyProfile company,
        long publishedOpeningsCount,
        List<String> activeRoles
    ) {
        return new CompanyProfileDto(
            company.getId(),
            company.getRecruiter().getId(),
            company.getRecruiter().getFullName(),
            company.getCompanyName(),
            company.getIndustry(),
            company.getWebsite(),
            company.getLocation(),
            company.getDescription(),
            company.getContactEmail(),
            publishedOpeningsCount,
            activeRoles,
            company.isVerified()
        );
    }

    private static String formatDepartments(List<String> departments) {
        if (departments == null || departments.isEmpty()) {
            return null;
        }
        String joined = departments.stream()
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .distinct()
            .collect(Collectors.joining(", "));
        return joined.isEmpty() ? null : joined;
    }

    private static String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
