package com.placementportal.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.placementportal.dto.*;
import com.placementportal.entity.*;
import com.placementportal.enums.ApplicationStatus;
import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.PostingType;
import com.placementportal.enums.Role;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final CompanyProfileRepository companyProfileRepository;
    private final JobPostingRepository jobPostingRepository;
    private final ApplicationRepository applicationRepository;
    private final ApplicationStatusHistoryRepository historyRepository;
    private final PostingSkillRepository postingSkillRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final PlacementDriveRepository placementDriveRepository;
    private final SkillGapService skillGapService;
    private final NotificationService notificationService;
    private final SkillTestAttemptRepository attemptRepository;
    private final PlacementPolicyService placementPolicyService;
    private final ObjectMapper objectMapper;

    @Autowired
    public AdminService(
        UserRepository userRepository,
        StudentProfileRepository studentProfileRepository,
        CompanyProfileRepository companyProfileRepository,
        JobPostingRepository jobPostingRepository,
        ApplicationRepository applicationRepository,
        ApplicationStatusHistoryRepository historyRepository,
        PostingSkillRepository postingSkillRepository,
        StudentSkillRepository studentSkillRepository,
        PlacementDriveRepository placementDriveRepository,
        SkillGapService skillGapService,
        NotificationService notificationService,
        SkillTestAttemptRepository attemptRepository,
        PlacementPolicyService placementPolicyService,
        ObjectMapper objectMapper
    ) {
        this.userRepository = userRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.companyProfileRepository = companyProfileRepository;
        this.jobPostingRepository = jobPostingRepository;
        this.applicationRepository = applicationRepository;
        this.historyRepository = historyRepository;
        this.postingSkillRepository = postingSkillRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.placementDriveRepository = placementDriveRepository;
        this.skillGapService = skillGapService;
        this.notificationService = notificationService;
        this.attemptRepository = attemptRepository;
        this.placementPolicyService = placementPolicyService;
        this.objectMapper = objectMapper;
    }

    public AdminService(
        UserRepository userRepository,
        StudentProfileRepository studentProfileRepository,
        CompanyProfileRepository companyProfileRepository,
        JobPostingRepository jobPostingRepository,
        ApplicationRepository applicationRepository,
        ApplicationStatusHistoryRepository historyRepository,
        PostingSkillRepository postingSkillRepository,
        StudentSkillRepository studentSkillRepository,
        PlacementDriveRepository placementDriveRepository,
        SkillGapService skillGapService,
        NotificationService notificationService
    ) {
        this(
            userRepository,
            studentProfileRepository,
            companyProfileRepository,
            jobPostingRepository,
            applicationRepository,
            historyRepository,
            postingSkillRepository,
            studentSkillRepository,
            placementDriveRepository,
            skillGapService,
            notificationService,
            null,
            null,
            new ObjectMapper()
        );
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
        List<Application> allApps = applicationRepository.findAllWithPostingAndStudent();
        List<AdminDailyTrendDto> dailyTrend = computeDailyTrend(allApps);
        List<AdminCompanyHiringStatDto> topCompanies = computeTopHiringCompanies(allPostings, allApps);
        List<AdminSkillSupplyDemandDto> demandSupply = computeSkillDemandSupply(allPostings);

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
            commonMissingSkills,
            dailyTrend,
            topCompanies,
            demandSupply
        );
    }

    @Transactional(readOnly = true)
    public List<AdminStudentSummaryDto> listStudents() {
        List<User> students = userRepository.findByRoleOrderByCreatedAtDesc(Role.STUDENT);
        if (students.isEmpty()) {
            return List.of();
        }
        List<Long> userIds = students.stream().map(User::getId).toList();
        Map<Long, StudentProfile> profilesByUserId = studentProfileRepository.findByUserIdIn(userIds).stream()
            .collect(Collectors.toMap(sp -> sp.getUser().getId(), sp -> sp));

        Map<Long, List<SkillDto>> skillsByUserId = studentSkillRepository.findByStudentUserIdInWithSkill(userIds).stream()
            .collect(Collectors.groupingBy(
                ss -> ss.getStudentProfile().getUser().getId(),
                Collectors.mapping(ss -> SkillService.toDto(ss.getSkill()), Collectors.toList())
            ));

        List<Application> allApps = applicationRepository.findAllWithPostingAndStudent();
        Map<Long, List<Application>> appsByStudentId = allApps.stream()
            .collect(Collectors.groupingBy(a -> a.getStudent().getId()));

        return students.stream().map(u -> {
            StudentProfile p = profilesByUserId.get(u.getId());
            boolean hasPhoto = p != null && p.getPhotoData() != null && p.getPhotoData().length > 0;
            boolean hasResume = p != null && p.getResumeData() != null && p.getResumeData().length > 0;
            List<Application> stuApps = appsByStudentId.getOrDefault(u.getId(), List.of());
            long shortlisted = stuApps.stream().filter(a -> a.getStatus() == ApplicationStatus.SHORTLISTED).count();
            long selected = stuApps.stream().filter(a -> a.getStatus() == ApplicationStatus.SELECTED).count();

            return new AdminStudentSummaryDto(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                p != null ? p.getDepartment() : null,
                p != null ? p.getGraduationYear() : null,
                p != null ? p.getCgpa() : null,
                p != null ? p.getAtsScore() : null,
                p != null ? p.getAtsGrade() : null,
                hasPhoto,
                hasPhoto ? "/api/students/" + u.getId() + "/photo" : null,
                hasResume,
                p != null ? p.getResumeFilename() : null,
                hasResume ? "/api/students/" + u.getId() + "/resume" : null,
                skillsByUserId.getOrDefault(u.getId(), List.of()),
                stuApps.size(),
                shortlisted,
                selected,
                u.getCreatedAt()
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<AdminRecruiterSummaryDto> listRecruiters() {
        List<User> recruiters = userRepository.findByRoleOrderByCreatedAtDesc(Role.RECRUITER);
        if (recruiters.isEmpty()) {
            return List.of();
        }
        Map<Long, CompanyProfile> companyByRecruiterId = companyProfileRepository.findAll().stream()
            .filter(c -> c.getRecruiter() != null)
            .collect(Collectors.toMap(c -> c.getRecruiter().getId(), c -> c, (a, b) -> a));

        List<JobPosting> allPostings = jobPostingRepository.findAll();
        Map<Long, Long> applicantCounts = loadApplicantCounts(allPostings.stream().map(JobPosting::getId).toList());
        Map<Long, List<JobPosting>> postingsByRecruiterId = allPostings.stream()
            .filter(p -> p.getRecruiter() != null)
            .collect(Collectors.groupingBy(p -> p.getRecruiter().getId()));

        return recruiters.stream().map(r -> {
            CompanyProfile cp = companyByRecruiterId.get(r.getId());
            List<AdminRecruiterPostingRefDto> roles = postingsByRecruiterId.getOrDefault(r.getId(), List.of()).stream()
                .sorted(Comparator.comparing(JobPosting::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(p -> new AdminRecruiterPostingRefDto(
                    p.getId(),
                    p.getTitle(),
                    p.getPostingType(),
                    p.getStatus(),
                    p.getLocation(),
                    applicantCounts.getOrDefault(p.getId(), 0L),
                    PostingService.effectiveDeadline(p)
                ))
                .toList();

            String companyName = cp != null
                ? cp.getCompanyName()
                : (!roles.isEmpty() ? postingsByRecruiterId.get(r.getId()).get(0).getCompanyName() : "Company profile pending");

            return new AdminRecruiterSummaryDto(
                r.getId(),
                r.getFullName(),
                r.getEmail(),
                companyName,
                cp != null ? cp.getIndustry() : null,
                cp != null ? cp.getLocation() : null,
                cp != null ? cp.getWebsite() : null,
                cp != null ? cp.getContactEmail() : r.getEmail(),
                cp == null || cp.isVerified(),
                roles,
                r.getCreatedAt()
            );
        }).toList();
    }

    @Transactional
    public void verifyRecruiter(Long recruiterUserId, boolean verified) {
        User recruiter = userRepository.findById(recruiterUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Recruiter not found"));
        if (recruiter.getRole() != Role.RECRUITER) {
            throw new BadRequestException("Account is not a recruiter");
        }
        CompanyProfile cp = companyProfileRepository.findByRecruiterId(recruiterUserId)
            .orElseGet(() -> {
                CompanyProfile created = new CompanyProfile();
                created.setRecruiter(recruiter);
                created.setCompanyName(recruiter.getFullName() + " Hiring");
                created.setContactEmail(recruiter.getEmail());
                return created;
            });
        cp.setVerified(verified);
        companyProfileRepository.save(cp);

        notificationService.createNotification(
            recruiter,
            "RECRUITER_VERIFIED",
            verified ? "Recruiter account verified" : "Recruiter verification paused",
            verified
                ? "Placement cell verified " + cp.getCompanyName() + ". You can now publish campus job postings."
                : "Placement cell set " + cp.getCompanyName() + " to pending verification.",
            "/recruiter/postings"
        );
    }

    @Transactional(readOnly = true)
    public List<PostingSummaryDto> listPublishedOpenings() {
        List<JobPosting> published = jobPostingRepository.findByStatusOrderByPublishedAtDescCreatedAtDesc(PostingStatus.PUBLISHED);
        if (published.isEmpty()) {
            return List.of();
        }
        List<Long> postingIds = published.stream().map(JobPosting::getId).toList();
        Map<Long, List<Skill>> skillsByPosting = postingSkillRepository.findByPostingIdInWithSkill(postingIds).stream()
            .collect(Collectors.groupingBy(
                ps -> ps.getPosting().getId(),
                Collectors.mapping(PostingSkill::getSkill, Collectors.toList())
            ));
        Map<Long, Long> applicantCounts = loadApplicantCounts(postingIds);

        return published.stream().map(p -> {
            LocalDate deadline = PostingService.effectiveDeadline(p);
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
                PostingService.computeDaysRemaining(deadline),
                skillsByPosting.getOrDefault(p.getId(), List.of()).stream().map(SkillService::toDto).toList(),
                applicantCounts.getOrDefault(p.getId(), 0L),
                p.getPublishedAt(),
                p.getCreatedAt(),
                null,
                null,
                PostingService.parseHiringRounds(p.getHiringRoundsJson())
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<AdminApplicationRecordDto> listApplications(ApplicationStatus statusFilter) {
        List<Application> all = applicationRepository.findAllWithPostingAndStudent();
        List<Application> filtered = statusFilter == null
            ? all
            : all.stream().filter(a -> a.getStatus() == statusFilter).toList();
        if (filtered.isEmpty()) {
            return List.of();
        }

        List<Long> studentUserIds = filtered.stream().map(a -> a.getStudent().getId()).distinct().toList();
        Map<Long, StudentProfile> profilesByUserId = studentProfileRepository.findByUserIdIn(studentUserIds).stream()
            .collect(Collectors.toMap(sp -> sp.getUser().getId(), sp -> sp));

        List<Long> appIds = filtered.stream().map(Application::getId).toList();
        Map<Long, String> latestNoteByAppId = new HashMap<>();
        for (ApplicationStatusHistory h : historyRepository.findByApplicationIdInWithActor(appIds)) {
            if (h.getNote() != null && !h.getNote().isBlank()) {
                latestNoteByAppId.put(h.getApplication().getId(), h.getNote());
            }
        }

        return filtered.stream().map(a -> {
            User stu = a.getStudent();
            JobPosting p = a.getPosting();
            StudentProfile prof = profilesByUserId.get(stu.getId());
            boolean hasPhoto = prof != null && prof.getPhotoData() != null && prof.getPhotoData().length > 0;
            boolean hasResume = prof != null && prof.getResumeData() != null && prof.getResumeData().length > 0;
            return new AdminApplicationRecordDto(
                a.getId(),
                p.getId(),
                p.getTitle(),
                p.getCompanyName(),
                p.getPostingType(),
                stu.getId(),
                stu.getFullName(),
                stu.getEmail(),
                prof != null ? prof.getDepartment() : null,
                prof != null ? prof.getGraduationYear() : null,
                prof != null ? prof.getCgpa() : null,
                hasPhoto,
                hasPhoto ? "/api/students/" + stu.getId() + "/photo" : null,
                hasResume,
                hasResume ? "/api/students/" + stu.getId() + "/resume" : null,
                a.getStatus(),
                a.getAppliedAt(),
                a.getUpdatedAt(),
                latestNoteByAppId.get(a.getId())
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<DepartmentReportRowDto> getDepartmentReport() {
        List<User> students = userRepository.findByRoleOrderByCreatedAtDesc(Role.STUDENT);
        if (students.isEmpty()) {
            return List.of();
        }
        List<Long> userIds = students.stream().map(User::getId).toList();
        Map<Long, StudentProfile> profiles = studentProfileRepository.findByUserIdIn(userIds).stream()
            .collect(Collectors.toMap(sp -> sp.getUser().getId(), sp -> sp));
        Map<Long, List<Application>> appsByStudent = applicationRepository.findAllWithPostingAndStudent().stream()
            .collect(Collectors.groupingBy(a -> a.getStudent().getId()));

        Map<String, List<User>> byDept = students.stream()
            .collect(Collectors.groupingBy(u -> {
                StudentProfile sp = profiles.get(u.getId());
                String dept = sp != null ? sp.getDepartment() : null;
                return (dept == null || dept.isBlank()) ? "Unassigned" : dept.trim();
            }));

        return byDept.entrySet().stream()
            .map(entry -> {
                String dept = entry.getKey();
                List<User> members = entry.getValue();
                long appliedStudents = 0;
                long shortlisted = 0;
                long selected = 0;
                double cgpaSum = 0;
                int cgpaCount = 0;
                double atsSum = 0;
                int atsCount = 0;
                String topComp = "—";
                double bestNumericComp = -1;

                for (User u : members) {
                    StudentProfile sp = profiles.get(u.getId());
                    if (sp != null && sp.getCgpa() != null) {
                        cgpaSum += sp.getCgpa().doubleValue();
                        cgpaCount++;
                    }
                    if (sp != null && sp.getAtsScore() != null) {
                        atsSum += sp.getAtsScore().doubleValue();
                        atsCount++;
                    }
                    List<Application> apps = appsByStudent.getOrDefault(u.getId(), List.of());
                    if (!apps.isEmpty()) {
                        appliedStudents++;
                    }
                    for (Application a : apps) {
                        if (a.getStatus() == ApplicationStatus.SHORTLISTED) shortlisted++;
                        if (a.getStatus() == ApplicationStatus.SELECTED) {
                            selected++;
                            String c = a.getPosting().getCompensation();
                            if (c != null && !c.isBlank()) {
                                double numeric = parseCompensationRank(c);
                                if (numeric > bestNumericComp) {
                                    bestNumericComp = numeric;
                                    topComp = c;
                                }
                            }
                        }
                    }
                }
                double avgCgpa = cgpaCount == 0 ? 0.0 : Math.round((cgpaSum / cgpaCount) * 100.0) / 100.0;
                double avgAts = atsCount == 0 ? 0.0 : Math.round((atsSum / atsCount) * 10.0) / 10.0;
                return new DepartmentReportRowDto(
                    dept,
                    members.size(),
                    appliedStudents,
                    shortlisted,
                    selected,
                    avgCgpa,
                    avgAts,
                    topComp
                );
            })
            .sorted(Comparator.comparing(DepartmentReportRowDto::department, String.CASE_INSENSITIVE_ORDER))
            .toList();
    }

    @Transactional
    public AdminBroadcastResultDto broadcastOpening(Long postingId) {
        JobPosting posting = jobPostingRepository.findById(postingId)
            .orElseThrow(() -> new ResourceNotFoundException("Job posting not found"));
        if (posting.getStatus() != PostingStatus.PUBLISHED) {
            throw new BadRequestException("Only published openings can be broadcast to eligible students");
        }
        List<User> students = userRepository.findByRoleOrderByCreatedAtDesc(Role.STUDENT);
        if (students.isEmpty()) {
            return new AdminBroadcastResultDto(posting.getId(), posting.getTitle(), 0);
        }
        List<Long> userIds = students.stream().map(User::getId).toList();
        Map<Long, StudentProfile> profiles = studentProfileRepository.findByUserIdIn(userIds).stream()
            .collect(Collectors.toMap(sp -> sp.getUser().getId(), sp -> sp));

        int sent = 0;
        for (User stu : students) {
            if (applicationRepository.existsByStudentIdAndPostingId(stu.getId(), postingId)) {
                continue;
            }
            StudentProfile prof = profiles.get(stu.getId());
            if (skillGapService.evaluateEligibility(posting, prof).eligible()) {
                notificationService.createNotification(
                    stu,
                    "ELIGIBLE_OPENING_ALERT",
                    "New eligible role: " + posting.getTitle(),
                    posting.getCompanyName() + " (" + posting.getLocation() + ") matches your academic eligibility. Inspect your skill gap and apply before the deadline.",
                    "/opportunities/" + posting.getId()
                );
                sent++;
            }
        }
        return new AdminBroadcastResultDto(posting.getId(), posting.getTitle(), sent);
    }

    private static double parseCompensationRank(String text) {
        String digits = text.replaceAll("[^0-9.]", "");
        if (digits.isBlank()) return 0;
        try {
            double val = Double.parseDouble(digits);
            return text.toLowerCase().contains("month") ? val / 100000.0 : val;
        } catch (NumberFormatException ex) {
            return 0;
        }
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

    private List<AdminDailyTrendDto> computeDailyTrend(List<Application> allApps) {
        if (allApps.isEmpty()) {
            return List.of();
        }
        ZoneId zone = ZoneId.systemDefault();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd MMM");
        Map<LocalDate, List<Application>> byDate = allApps.stream()
            .filter(a -> a.getAppliedAt() != null)
            .collect(Collectors.groupingBy(a -> a.getAppliedAt().atZone(zone).toLocalDate()));

        return byDate.entrySet().stream()
            .sorted(Map.Entry.comparingByKey())
            .skip(Math.max(0, byDate.size() - 10L))
            .map(e -> {
                List<Application> list = e.getValue();
                long shortlisted = list.stream().filter(a -> a.getStatus() == ApplicationStatus.SHORTLISTED).count();
                long selected = list.stream().filter(a -> a.getStatus() == ApplicationStatus.SELECTED).count();
                return new AdminDailyTrendDto(e.getKey().format(fmt), list.size(), shortlisted, selected);
            })
            .toList();
    }

    private List<AdminCompanyHiringStatDto> computeTopHiringCompanies(
        List<JobPosting> allPostings,
        List<Application> allApps
    ) {
        Map<String, Long> openingsByComp = allPostings.stream()
            .filter(p -> p.getStatus() == PostingStatus.PUBLISHED)
            .collect(Collectors.groupingBy(JobPosting::getCompanyName, Collectors.counting()));
        Map<String, List<Application>> appsByComp = allApps.stream()
            .collect(Collectors.groupingBy(a -> a.getPosting().getCompanyName()));

        Set<String> companies = new HashSet<>(openingsByComp.keySet());
        companies.addAll(appsByComp.keySet());

        return companies.stream()
            .map(name -> {
                List<Application> compApps = appsByComp.getOrDefault(name, List.of());
                long shortlisted = compApps.stream().filter(a -> a.getStatus() == ApplicationStatus.SHORTLISTED).count();
                long selected = compApps.stream().filter(a -> a.getStatus() == ApplicationStatus.SELECTED).count();
                return new AdminCompanyHiringStatDto(
                    name,
                    openingsByComp.getOrDefault(name, 0L),
                    compApps.size(),
                    shortlisted,
                    selected
                );
            })
            .sorted((a, b) -> {
                int c1 = Long.compare(b.selectedCount(), a.selectedCount());
                if (c1 != 0) return c1;
                int c2 = Long.compare(b.totalApplications(), a.totalApplications());
                return c2 != 0 ? c2 : a.companyName().compareToIgnoreCase(b.companyName());
            })
            .limit(6)
            .toList();
    }

    private List<AdminSkillSupplyDemandDto> computeSkillDemandSupply(List<JobPosting> allPostings) {
        List<Long> publishedIds = allPostings.stream()
            .filter(p -> p.getStatus() == PostingStatus.PUBLISHED)
            .map(JobPosting::getId)
            .toList();
        if (publishedIds.isEmpty()) {
            return List.of();
        }
        Map<Long, Skill> skillMap = new HashMap<>();
        Map<Long, Set<Long>> postingIdsBySkill = new HashMap<>();
        for (PostingSkill ps : postingSkillRepository.findByPostingIdInWithSkill(publishedIds)) {
            Skill s = ps.getSkill();
            skillMap.putIfAbsent(s.getId(), s);
            postingIdsBySkill.computeIfAbsent(s.getId(), k -> new HashSet<>()).add(ps.getPosting().getId());
        }

        List<Long> studentUserIds = userRepository.findByRoleOrderByCreatedAtDesc(Role.STUDENT).stream()
            .map(User::getId).toList();
        Map<Long, Set<Long>> studentIdsBySkill = new HashMap<>();
        if (!studentUserIds.isEmpty()) {
            for (StudentSkill ss : studentSkillRepository.findByStudentUserIdInWithSkill(studentUserIds)) {
                studentIdsBySkill
                    .computeIfAbsent(ss.getSkill().getId(), k -> new HashSet<>())
                    .add(ss.getStudentProfile().getUser().getId());
            }
        }

        return postingIdsBySkill.entrySet().stream()
            .map(e -> {
                Skill s = skillMap.get(e.getKey());
                long demand = e.getValue().size();
                long supply = studentIdsBySkill.getOrDefault(e.getKey(), Set.of()).size();
                return new AdminSkillSupplyDemandDto(s.getId(), s.getName(), s.getCategory(), demand, supply);
            })
            .sorted((a, b) -> {
                int c = Long.compare(b.demandingPostingsCount(), a.demandingPostingsCount());
                if (c != 0) return c;
                return Long.compare(a.verifiedStudentsCount(), b.verifiedStudentsCount());
            })
            .limit(10)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminProctoringLogDto> listProctoringLogs() {
        if (attemptRepository == null) {
            return List.of();
        }
        return attemptRepository.findAllWithStudentAndSkillOrderByAttemptedAtDesc().stream()
            .map(a -> {
                int pct = a.getTotalQuestions() > 0
                    ? (int) Math.round((a.getScore() * 100.0) / a.getTotalQuestions())
                    : 0;
                return new AdminProctoringLogDto(
                    a.getId(),
                    a.getStudent().getId(),
                    a.getStudent().getFullName(),
                    a.getStudent().getEmail(),
                    a.getSkill().getId(),
                    a.getSkill().getName(),
                    a.getScore(),
                    a.getTotalQuestions(),
                    pct,
                    a.isPassed(),
                    a.getViolationCount(),
                    a.getAutoSubmittedReason(),
                    readProctoringEvents(a.getProctoringEventsJson()),
                    a.isAdminOverrideVerified(),
                    a.getOverrideNote(),
                    a.getAttemptedAt()
                );
            })
            .toList();
    }

    @Transactional
    public void overrideProctoringAttempt(Long attemptId, String note) {
        if (attemptRepository == null) {
            throw new BadRequestException("Proctoring repository unavailable.");
        }
        SkillTestAttempt attempt = attemptRepository.findById(attemptId)
            .orElseThrow(() -> new ResourceNotFoundException("Skill test attempt not found"));
        StudentProfile profile = studentProfileRepository.findByUserId(attempt.getStudent().getId())
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        String cleanNote = (note != null && !note.isBlank())
            ? note.trim()
            : "Verified manually after placement cell proctoring audit.";
        if (cleanNote.length() > 300) {
            cleanNote = cleanNote.substring(0, 297) + "...";
        }

        attempt.setAdminOverrideVerified(true);
        attempt.setOverrideNote(cleanNote);
        attemptRepository.save(attempt);

        Optional<StudentSkill> existing = studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId()).stream()
            .filter(ss -> ss.getSkill().getId().equals(attempt.getSkill().getId()))
            .findFirst();
        if (existing.isPresent()) {
            StudentSkill ss = existing.get();
            ss.setVerified(true);
            studentSkillRepository.save(ss);
        } else {
            StudentSkill ss = new StudentSkill();
            ss.setStudentProfile(profile);
            ss.setSkill(attempt.getSkill());
            ss.setVerified(true);
            ss.setLastQuizScore(attempt.getScore());
            studentSkillRepository.save(ss);
        }

        notificationService.createNotification(
            attempt.getStudent(),
            "SKILL_OVERRIDE",
            attempt.getSkill().getName() + " verified by Placement Cell",
            "An admin reviewed your skill test attempt and granted verification (" + cleanNote + ").",
            "/student/profile"
        );
    }

    @Transactional(readOnly = true)
    public PlacementPolicyDto getPolicy() {
        return placementPolicyService.getPolicy();
    }

    @Transactional
    public PlacementPolicyDto updatePolicy(PlacementPolicyDto req) {
        return placementPolicyService.updatePolicy(req);
    }

    @Transactional
    public DriveReminderResultDto sendDriveAndDeadlineReminders() {
        Instant now = Instant.now();
        Instant cutoff48h = now.plus(48, ChronoUnit.HOURS);

        List<PlacementDrive> upcomingDrives = placementDriveRepository.findUpcomingWithPosting(now).stream()
            .filter(d -> d.getDriveDate() != null && !d.getDriveDate().isAfter(cutoff48h))
            .toList();

        LocalDate today = LocalDate.now();
        LocalDate twoDaysOut = today.plusDays(2);
        List<JobPosting> closingOpenings = jobPostingRepository
            .findByStatusOrderByPublishedAtDescCreatedAtDesc(PostingStatus.PUBLISHED).stream()
            .filter(p -> {
                LocalDate dl = PostingService.effectiveDeadline(p);
                return dl != null && !dl.isBefore(today) && !dl.isAfter(twoDaysOut);
            })
            .toList();

        List<User> students = userRepository.findByRoleOrderByCreatedAtDesc(Role.STUDENT);
        Map<Long, StudentProfile> profileByUser = studentProfileRepository
            .findByUserIdIn(students.stream().map(User::getId).toList())
            .stream()
            .collect(Collectors.toMap(sp -> sp.getUser().getId(), sp -> sp));

        int sent = 0;
        for (PlacementDrive drive : upcomingDrives) {
            JobPosting posting = drive.getPosting();
            String companyName = posting != null ? posting.getCompanyName() : "Campus Partner";
            for (User stu : students) {
                StudentProfile sp = profileByUser.get(stu.getId());
                if (posting == null || skillGapService.evaluateEligibility(posting, sp).eligible()) {
                    notificationService.createNotification(
                        stu,
                        "DRIVE_REMINDER",
                        "Drive in <48h: " + companyName + " · " + drive.getTitle(),
                        "Scheduled " + drive.getDriveDate() + " at " + drive.getLocationOrMode() + ". Keep your resume and calendar invite ready.",
                        "/drives"
                    );
                    sent++;
                }
            }
        }

        for (JobPosting opening : closingOpenings) {
            Set<Long> applied = new HashSet<>(applicationRepository.findByPostingIdWithStudent(opening.getId())
                .stream().map(a -> a.getStudent().getId()).toList());
            for (User stu : students) {
                if (applied.contains(stu.getId())) continue;
                StudentProfile sp = profileByUser.get(stu.getId());
                if (skillGapService.evaluateEligibility(opening, sp).eligible()) {
                    notificationService.createNotification(
                        stu,
                        "DEADLINE_REMINDER",
                        "Deadline <48h: " + opening.getTitle() + " @ " + opening.getCompanyName(),
                        "Closing on " + PostingService.effectiveDeadline(opening) + ". Submit your application before the portal closes.",
                        "/opportunities/" + opening.getId()
                    );
                    sent++;
                }
            }
        }

        StringBuilder digest = new StringBuilder();
        digest.append("Campus Placement Reminder Digest (<48h):\n");
        digest.append("- Upcoming drives: ").append(upcomingDrives.size()).append("\n");
        upcomingDrives.forEach(d -> digest.append("  • ")
            .append(d.getPosting() != null ? d.getPosting().getCompanyName() : "Campus Partner")
            .append(" - ").append(d.getTitle())
            .append(" (").append(d.getLocationOrMode()).append(")\n"));
        digest.append("- Closing openings: ").append(closingOpenings.size()).append("\n");
        closingOpenings.forEach(o -> digest.append("  • ").append(o.getTitle()).append(" @ ").append(o.getCompanyName())
            .append(" (Deadline: ").append(PostingService.effectiveDeadline(o)).append(")\n"));

        return new DriveReminderResultDto(upcomingDrives.size(), closingOpenings.size(), sent, digest.toString().trim());
    }

    private List<ProctoringEventDto> readProctoringEvents(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }
}
