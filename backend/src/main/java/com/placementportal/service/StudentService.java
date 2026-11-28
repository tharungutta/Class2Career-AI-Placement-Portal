package com.placementportal.service;

import com.placementportal.dto.*;
import com.placementportal.entity.*;
import com.placementportal.enums.PostingStatus;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class StudentService {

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
        SkillGapService skillGapService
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

        return new StudentProfileDto(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            profile.getDepartment(),
            profile.getGraduationYear(),
            profile.getCgpa(),
            profile.getBio(),
            skills
        );
    }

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

        List<Long> postingIds = published.stream().map(JobPosting::getId).toList();
        Map<Long, List<Skill>> skillsByPosting = postingSkillRepository.findByPostingIdInWithSkill(postingIds)
            .stream()
            .collect(Collectors.groupingBy(
                ps -> ps.getPosting().getId(),
                Collectors.mapping(PostingSkill::getSkill, Collectors.toList())
            ));

        Map<Long, Long> applicantCounts = loadApplicantCounts(postingIds);

        return published.stream()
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
                    required.stream().map(SkillService::toDto).toList(),
                    applicantCounts.getOrDefault(posting.getId(), 0L),
                    posting.getPublishedAt(),
                    posting.getCreatedAt(),
                    skillMatch,
                    eligibility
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

        studentSkillRepository.deleteByStudentProfileId(profile.getId());
        studentSkillRepository.flush();

        for (Skill skill : skills) {
            StudentSkill ss = new StudentSkill();
            ss.setStudentProfile(profile);
            ss.setSkill(skill);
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
