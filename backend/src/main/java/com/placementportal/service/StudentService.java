package com.placementportal.service;

import com.placementportal.dto.*;
import com.placementportal.entity.*;
import com.placementportal.enums.PostingStatus;
import com.placementportal.enums.Role;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ForbiddenException;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.*;
import com.placementportal.security.AuthenticatedUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class StudentService {

    private static final long MAX_PHOTO_BYTES = 2 * 1024 * 1024;
    private static final long MAX_RESUME_BYTES = 5 * 1024 * 1024;
    private static final Set<String> ALLOWED_PHOTO_TYPES = Set.of("image/png", "image/jpeg", "image/webp");
    private static final Set<String> ALLOWED_RESUME_TYPES = Set.of(
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final SkillRepository skillRepository;
    private final JobPostingRepository jobPostingRepository;
    private final PostingSkillRepository postingSkillRepository;
    private final LearningResourceRepository learningResourceRepository;
    private final LearningGoalProgressRepository learningGoalProgressRepository;
    private final ApplicationRepository applicationRepository;
    private final SkillGapService skillGapService;
    private final AtsAnalysisService atsAnalysisService;

    public StudentService(
        UserRepository userRepository,
        StudentProfileRepository studentProfileRepository,
        StudentSkillRepository studentSkillRepository,
        SkillRepository skillRepository,
        JobPostingRepository jobPostingRepository,
        PostingSkillRepository postingSkillRepository,
        LearningResourceRepository learningResourceRepository,
        LearningGoalProgressRepository learningGoalProgressRepository,
        ApplicationRepository applicationRepository,
        SkillGapService skillGapService,
        AtsAnalysisService atsAnalysisService
    ) {
        this.userRepository = userRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.skillRepository = skillRepository;
        this.jobPostingRepository = jobPostingRepository;
        this.postingSkillRepository = postingSkillRepository;
        this.learningResourceRepository = learningResourceRepository;
        this.learningGoalProgressRepository = learningGoalProgressRepository;
        this.applicationRepository = applicationRepository;
        this.skillGapService = skillGapService;
        this.atsAnalysisService = atsAnalysisService;
    }

    @Transactional(readOnly = true)
    public StudentProfileDto getProfile(Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student account not found"));
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        List<SkillDto> skills = studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
            .stream()
            .map(ss -> SkillService.toDto(ss.getSkill()))
            .toList();

        boolean hasPhoto = profile.getPhotoData() != null && profile.getPhotoData().length > 0;
        boolean hasResume = profile.getResumeData() != null && profile.getResumeData().length > 0;
        boolean atsEligible = hasResume
            && profile.getAtsScore() != null
            && profile.getAtsScore().compareTo(BigDecimal.valueOf(AtsAnalysisService.PASSING_ATS_THRESHOLD)) > 0;

        return new StudentProfileDto(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            profile.getDepartment(),
            profile.getGraduationYear(),
            profile.getCgpa(),
            profile.getBio(),
            hasPhoto,
            hasPhoto ? "/api/students/" + user.getId() + "/photo?v=" + profile.getUpdatedAt().toEpochMilli() : null,
            hasResume,
            profile.getResumeFilename(),
            hasResume ? "/api/students/" + user.getId() + "/resume" : null,
            profile.getResumeUpdatedAt(),
            profile.getAtsScore(),
            profile.getAtsGrade(),
            profile.getAtsAnalyzedAt(),
            atsEligible,
            skills
        );
    }

    @Transactional
    public StudentProfileDto uploadPhoto(Long userId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Select a PNG, JPG, or WEBP photo to upload");
        }
        if (file.getSize() > MAX_PHOTO_BYTES) {
            throw new BadRequestException("Profile photo must be 2 MB or smaller");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_PHOTO_TYPES.contains(contentType.toLowerCase())) {
            throw new BadRequestException("Profile photo must be a PNG, JPEG, or WEBP image");
        }

        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        try {
            profile.setPhotoData(file.getBytes());
        } catch (IOException ex) {
            throw new BadRequestException("Could not read uploaded photo");
        }
        profile.setPhotoContentType(contentType.toLowerCase());
        profile.setPhotoFilename(sanitizeFilename(file.getOriginalFilename(), "profile-photo"));
        studentProfileRepository.saveAndFlush(profile);
        return getProfile(userId);
    }

    @Transactional
    public StudentProfileDto deletePhoto(Long userId) {
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        profile.setPhotoData(null);
        profile.setPhotoContentType(null);
        profile.setPhotoFilename(null);
        studentProfileRepository.saveAndFlush(profile);
        return getProfile(userId);
    }

    @Transactional
    public StudentProfileDto uploadResume(Long userId, MultipartFile file) {
        validateResumeFile(file);
        String filename = sanitizeFilename(file.getOriginalFilename(), "resume.pdf");
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";

        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));

        try {
            profile.setResumeData(file.getBytes());
        } catch (IOException ex) {
            throw new BadRequestException("Could not read uploaded resume");
        }
        profile.setResumeContentType(
            ALLOWED_RESUME_TYPES.contains(contentType) ? contentType : "application/pdf"
        );
        profile.setResumeFilename(filename);
        profile.setResumeUpdatedAt(Instant.now());
        studentProfileRepository.saveAndFlush(profile);
        atsAnalysisService.evaluateAndPersist(profile);
        return getProfile(userId);
    }

    @Transactional
    public StudentProfileDto deleteResume(Long userId) {
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        profile.setResumeData(null);
        profile.setResumeContentType(null);
        profile.setResumeFilename(null);
        profile.setResumeUpdatedAt(null);
        profile.setAtsScore(null);
        profile.setAtsGrade(null);
        profile.setAtsReportJson(null);
        profile.setAtsAnalyzedAt(null);
        studentProfileRepository.saveAndFlush(profile);
        return getProfile(userId);
    }

    @Transactional(readOnly = true)
    public MediaPayload loadAuthorizedPhoto(Long studentUserId, AuthenticatedUser viewer) {
        authorizeMediaViewer(studentUserId, viewer);
        StudentProfile profile = studentProfileRepository.findByUserId(studentUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        if (profile.getPhotoData() == null || profile.getPhotoData().length == 0) {
            throw new ResourceNotFoundException("Profile photo not found");
        }
        return new MediaPayload(
            profile.getPhotoData(),
            profile.getPhotoContentType() != null ? profile.getPhotoContentType() : "image/png",
            profile.getPhotoFilename() != null ? profile.getPhotoFilename() : "photo"
        );
    }

    @Transactional(readOnly = true)
    public MediaPayload loadAuthorizedResume(Long studentUserId, AuthenticatedUser viewer) {
        authorizeMediaViewer(studentUserId, viewer);
        StudentProfile profile = studentProfileRepository.findByUserId(studentUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        if (profile.getResumeData() == null || profile.getResumeData().length == 0) {
            throw new ResourceNotFoundException("Resume not found");
        }
        return new MediaPayload(
            profile.getResumeData(),
            profile.getResumeContentType() != null ? profile.getResumeContentType() : "application/pdf",
            profile.getResumeFilename() != null ? profile.getResumeFilename() : "resume.pdf"
        );
    }

    private void authorizeMediaViewer(Long studentUserId, AuthenticatedUser viewer) {
        if (viewer == null) {
            throw new ForbiddenException("Authentication required");
        }
        if (viewer.getRole() == Role.ADMIN) {
            return;
        }
        if (viewer.getRole() == Role.STUDENT) {
            if (!viewer.getId().equals(studentUserId)) {
                throw new ForbiddenException("You can only view your own profile files");
            }
            return;
        }
        if (viewer.getRole() == Role.RECRUITER) {
            if (!applicationRepository.existsByStudentIdAndPostingRecruiterId(studentUserId, viewer.getId())) {
                throw new ForbiddenException("You can only view files for students who applied to your postings");
            }
            return;
        }
        throw new ForbiddenException("Access denied");
    }

    static void validateResumeFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Select a PDF or Word resume file to upload");
        }
        if (file.getSize() > MAX_RESUME_BYTES) {
            throw new BadRequestException("Resume file must be 5 MB or smaller");
        }
        String filename = sanitizeFilename(file.getOriginalFilename(), "resume.pdf");
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        boolean extOk = filename.toLowerCase().endsWith(".pdf")
            || filename.toLowerCase().endsWith(".doc")
            || filename.toLowerCase().endsWith(".docx");
        if (!ALLOWED_RESUME_TYPES.contains(contentType) && !extOk) {
            throw new BadRequestException("Resume must be a PDF, DOC, or DOCX file");
        }
    }

    static String sanitizeFilename(String original, String fallback) {
        if (original == null || original.isBlank()) {
            return fallback;
        }
        String clean = original.replaceAll("[^A-Za-z0-9._-]", "_");
        return clean.length() > 180 ? clean.substring(clean.length() - 180) : clean;
    }

    public record MediaPayload(byte[] data, String contentType, String filename) {}

    @Transactional
    public StudentProfileDto updateProfile(Long userId, UpdateStudentProfileRequest request) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student account not found"));
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseGet(() -> {
                StudentProfile created = new StudentProfile();
                created.setUser(user);
                return studentProfileRepository.save(created);
            });

        user.setFullName(request.fullName().trim());
        userRepository.save(user);

        profile.setDepartment(trimOrNull(request.department()));
        profile.setGraduationYear(request.graduationYear());
        profile.setCgpa(request.cgpa());
        profile.setBio(trimOrNull(request.bio()));
        profile = studentProfileRepository.save(profile);

        if (request.skillIds() != null) {
            replaceSkills(profile, request.skillIds());
        }

        return getProfile(userId);
    }

    @Transactional
    public StudentProfileDto updateSkills(Long userId, UpdateStudentSkillsRequest request) {
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        replaceSkills(profile, request.skillIds());
        return getProfile(userId);
    }

    @Transactional(readOnly = true)
    public List<PostingSummaryDto> getRecommendations(Long userId) {
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        Set<Long> studentSkillIds = studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
            .stream()
            .map(ss -> ss.getSkill().getId())
            .collect(Collectors.toSet());

        List<JobPosting> published = jobPostingRepository.findByStatusOrderByPublishedAtDescCreatedAtDesc(PostingStatus.PUBLISHED);
        if (published.isEmpty()) {
            return List.of();
        }

        Set<Long> appliedPostingIds = new HashSet<>(applicationRepository.findAppliedPostingIdsByStudentId(userId));
        List<JobPosting> unapplied = published.stream()
            .filter(posting -> !PostingService.isExpired(posting))
            .filter(posting -> !appliedPostingIds.contains(posting.getId()))
            .toList();
        if (unapplied.isEmpty()) {
            return List.of();
        }

        List<Long> postingIds = unapplied.stream().map(JobPosting::getId).toList();
        Map<Long, List<Skill>> skillsByPosting = postingSkillRepository.findByPostingIdInWithSkill(postingIds)
            .stream()
            .collect(Collectors.groupingBy(
                ps -> ps.getPosting().getId(),
                Collectors.mapping(PostingSkill::getSkill, Collectors.toList())
            ));

        Map<Long, Long> applicantCounts = loadApplicantCounts(postingIds);

        return unapplied.stream()
            .map(posting -> {
                List<Skill> required = skillsByPosting.getOrDefault(posting.getId(), List.of());
                SkillMatchDto skillMatch = skillGapService.computeSkillMatch(required, studentSkillIds);
                EligibilityResultDto eligibility = skillGapService.evaluateEligibility(posting, profile);
                return new PostingSummaryDto(
                    posting.getId(),
                    posting.getTitle(),
                    posting.getCompanyName(),
                    posting.getCompanyProfile() != null ? posting.getCompanyProfile().getId() : null,
                    posting.getPostingType(),
                    posting.getLocation(),
                    posting.getCompensation(),
                    posting.getStatus(),
                    posting.getMinCgpa(),
                    SkillGapService.parseDepartments(posting.getEligibleDepartments()),
                    posting.getEligibleGraduationYear(),
                    PostingService.effectiveDeadline(posting),
                    PostingService.computeDaysRemaining(PostingService.effectiveDeadline(posting)),
                    required.stream().map(SkillService::toDto).toList(),
                    applicantCounts.getOrDefault(posting.getId(), 0L),
                    posting.getPublishedAt(),
                    posting.getCreatedAt(),
                    skillMatch,
                    eligibility,
                    PostingService.parseHiringRounds(posting.getHiringRoundsJson())
                );
            })
            .sorted((a, b) -> {
                Integer pa = a.skillMatch().matchPercentage();
                Integer pb = b.skillMatch().matchPercentage();
                if (pa == null && pb == null) {
                    return 0;
                }
                if (pa == null) return 1;
                if (pb == null) return -1;
                int cmp = Integer.compare(pb, pa);
                if (cmp != 0) return cmp;
                return Integer.compare(b.skillMatch().matchedCount(), a.skillMatch().matchedCount());
            })
            .toList();
    }

    @Transactional
    public LearningRoadmapDto updateRoadmapProgress(Long userId, UpdateRoadmapProgressRequest request) {
        User student = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student account not found"));
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        JobPosting posting = jobPostingRepository.findById(request.postingId())
            .orElseThrow(() -> new ResourceNotFoundException("Posting not found"));
        Skill skill = skillRepository.findById(request.skillId())
            .orElseThrow(() -> new ResourceNotFoundException("Skill not found"));
        LearningResource resource = learningResourceRepository.findById(request.learningResourceId())
            .orElseThrow(() -> new ResourceNotFoundException("Learning resource not found"));

        if (!resource.getSkill().getId().equals(skill.getId())) {
            throw new BadRequestException("Learning resource does not belong to the specified skill");
        }

        LearningGoalProgress progress = learningGoalProgressRepository
            .findByStudentIdAndPostingIdAndSkillIdAndLearningResourceId(
                userId, request.postingId(), request.skillId(), request.learningResourceId()
            )
            .orElseGet(() -> {
                LearningGoalProgress created = new LearningGoalProgress();
                created.setStudent(student);
                created.setPosting(posting);
                created.setSkill(skill);
                created.setLearningResource(resource);
                return created;
            });

        progress.setCompleted(request.completed());
        progress.setCompletedAt(request.completed() ? Instant.now() : null);
        learningGoalProgressRepository.save(progress);

        Set<Long> studentSkillIds = studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
            .stream()
            .map(ss -> ss.getSkill().getId())
            .collect(Collectors.toSet());
        List<Skill> required = postingSkillRepository.findByPostingIdWithSkill(posting.getId())
            .stream()
            .map(PostingSkill::getSkill)
            .toList();
        SkillMatchDto match = skillGapService.computeSkillMatch(required, studentSkillIds);
        return skillGapService.buildRoadmap(userId, posting.getId(), match.missingSkills());
    }

    private void replaceSkills(StudentProfile profile, List<Long> skillIds) {
        List<Long> uniqueIds = skillIds == null ? List.of() : skillIds.stream().distinct().toList();
        List<Skill> skills = uniqueIds.isEmpty() ? List.of() : skillRepository.findByIdIn(uniqueIds);
        if (skills.size() != uniqueIds.size()) {
            throw new BadRequestException("One or more selected skills do not exist in the catalog");
        }

        Map<Long, StudentSkill> existing = studentSkillRepository.findByStudentProfileIdWithSkill(profile.getId())
            .stream()
            .collect(Collectors.toMap(ss -> ss.getSkill().getId(), ss -> ss));

        studentSkillRepository.deleteByStudentProfileId(profile.getId());
        studentSkillRepository.flush();

        for (Skill skill : skills) {
            StudentSkill ss = new StudentSkill();
            ss.setStudentProfile(profile);
            ss.setSkill(skill);
            StudentSkill prev = existing.get(skill.getId());
            if (prev != null) {
                ss.setVerified(prev.isVerified());
                ss.setLastQuizScore(prev.getLastQuizScore());
            }
            studentSkillRepository.save(ss);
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

    private static String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
