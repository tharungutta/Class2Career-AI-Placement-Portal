package com.placementportal.service;

import com.placementportal.dto.*;
import com.placementportal.entity.JobPosting;
import com.placementportal.entity.LearningGoalProgress;
import com.placementportal.entity.LearningResource;
import com.placementportal.entity.Skill;
import com.placementportal.entity.StudentProfile;
import com.placementportal.repository.LearningGoalProgressRepository;
import com.placementportal.repository.LearningResourceRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class SkillGapService {

    private final LearningResourceRepository learningResourceRepository;
    private final LearningGoalProgressRepository learningGoalProgressRepository;

    public SkillGapService(
        LearningResourceRepository learningResourceRepository,
        LearningGoalProgressRepository learningGoalProgressRepository
    ) {
        this.learningResourceRepository = learningResourceRepository;
        this.learningGoalProgressRepository = learningGoalProgressRepository;
    }

    public SkillMatchDto computeSkillMatch(List<Skill> requiredSkills, Set<Long> studentSkillIds) {
        if (requiredSkills == null || requiredSkills.isEmpty()) {
            return new SkillMatchDto(
                null,
                0,
                0,
                true,
                List.of(),
                List.of(),
                "No required skills specified."
            );
        }

        List<SkillDto> matched = new ArrayList<>();
        List<SkillDto> missing = new ArrayList<>();

        for (Skill skill : requiredSkills) {
            SkillDto dto = SkillService.toDto(skill);
            if (studentSkillIds.contains(skill.getId())) {
                matched.add(dto);
            } else {
                missing.add(dto);
            }
        }

        int matchedCount = matched.size();
        int requiredCount = requiredSkills.size();
        int percentage = (int) Math.round((matchedCount * 100.0) / requiredCount);

        String explanation;
        if (matchedCount == requiredCount) {
            explanation = "Matches all " + requiredCount + " required skills: "
                + matched.stream().map(SkillDto::name).collect(Collectors.joining(", ")) + ".";
        } else if (matchedCount == 0) {
            explanation = "0 of " + requiredCount + " required skills matched yet. Missing: "
                + missing.stream().map(SkillDto::name).collect(Collectors.joining(", ")) + ".";
        } else {
            explanation = "Matched " + matchedCount + " of " + requiredCount + " ("
                + matched.stream().map(SkillDto::name).collect(Collectors.joining(", "))
                + "). Missing: "
                + missing.stream().map(SkillDto::name).collect(Collectors.joining(", ")) + ".";
        }

        return new SkillMatchDto(
            percentage,
            matchedCount,
            requiredCount,
            false,
            matched,
            missing,
            explanation
        );
    }

    public EligibilityResultDto evaluateEligibility(JobPosting posting, StudentProfile profile) {
        List<EligibilityCheckItemDto> checks = new ArrayList<>();

        if (posting.getMinCgpa() != null) {
            boolean met = profile != null
                && profile.getCgpa() != null
                && profile.getCgpa().compareTo(posting.getMinCgpa()) >= 0;
            String studentValue = (profile != null && profile.getCgpa() != null)
                ? profile.getCgpa().toPlainString()
                : "Not set";
            checks.add(new EligibilityCheckItemDto(
                "MIN_CGPA",
                "Minimum CGPA",
                ">= " + posting.getMinCgpa().toPlainString(),
                studentValue,
                met
            ));
        }

        List<String> allowedDepts = parseDepartments(posting.getEligibleDepartments());
        if (!allowedDepts.isEmpty()) {
            String studentDept = profile != null ? profile.getDepartment() : null;
            boolean met = studentDept != null && allowedDepts.stream()
                .anyMatch(d -> d.equalsIgnoreCase(studentDept.trim()));
            checks.add(new EligibilityCheckItemDto(
                "DEPARTMENT",
                "Eligible departments",
                String.join(", ", allowedDepts),
                (studentDept != null && !studentDept.isBlank()) ? studentDept : "Not set",
                met
            ));
        }

        if (posting.getEligibleGraduationYear() != null) {
            Integer studentYear = profile != null ? profile.getGraduationYear() : null;
            boolean met = studentYear != null && studentYear.equals(posting.getEligibleGraduationYear());
            checks.add(new EligibilityCheckItemDto(
                "GRADUATION_YEAR",
                "Graduation year",
                String.valueOf(posting.getEligibleGraduationYear()),
                studentYear != null ? String.valueOf(studentYear) : "Not set",
                met
            ));
        }

        if (checks.isEmpty()) {
            return new EligibilityResultDto(
                false,
                true,
                "No academic eligibility restrictions configured.",
                List.of()
            );
        }

        boolean eligible = checks.stream().allMatch(EligibilityCheckItemDto::met);
        long metCount = checks.stream().filter(EligibilityCheckItemDto::met).count();
        String summary = eligible
            ? "Meets all " + checks.size() + " configured eligibility criteria."
            : "Meets " + metCount + " of " + checks.size() + " configured eligibility criteria.";

        return new EligibilityResultDto(true, eligible, summary, checks);
    }

    public LearningRoadmapDto buildRoadmap(Long studentId, Long postingId, List<SkillDto> missingSkills) {
        if (missingSkills == null || missingSkills.isEmpty()) {
            return new LearningRoadmapDto(0, 0, 100, List.of());
        }

        List<Long> missingSkillIds = missingSkills.stream().map(SkillDto::id).toList();
        List<LearningResource> resources = learningResourceRepository
            .findBySkillIdInOrderBySkillIdAscDisplayOrderAsc(missingSkillIds);
        Map<Long, List<LearningResource>> resourcesBySkill = resources.stream()
            .collect(Collectors.groupingBy(r -> r.getSkill().getId(), LinkedHashMap::new, Collectors.toList()));

        List<LearningGoalProgress> progressList = learningGoalProgressRepository
            .findByStudentIdAndPostingId(studentId, postingId);
        Map<Long, LearningGoalProgress> progressByResourceId = progressList.stream()
            .collect(Collectors.toMap(p -> p.getLearningResource().getId(), p -> p, (a, b) -> a));

        int totalTasks = 0;
        int completedTasks = 0;
        List<MissingSkillRoadmapDto> items = new ArrayList<>();

        for (SkillDto missingSkill : missingSkills) {
            List<LearningResource> skillResources = resourcesBySkill.getOrDefault(missingSkill.id(), List.of());
            List<LearningResourceProgressDto> resourceDtos = new ArrayList<>();
            for (LearningResource res : skillResources) {
                LearningGoalProgress progress = progressByResourceId.get(res.getId());
                boolean done = progress != null && progress.isCompleted();
                totalTasks++;
                if (done) {
                    completedTasks++;
                }
                resourceDtos.add(new LearningResourceProgressDto(
                    res.getId(),
                    missingSkill.id(),
                    res.getTitle(),
                    res.getProvider(),
                    res.getResourceUrl(),
                    res.getResourceType(),
                    res.getPracticeTask(),
                    res.getEstimatedMinutes(),
                    res.getDisplayOrder(),
                    done,
                    done ? progress.getCompletedAt() : null
                ));
            }
            String primaryTask = skillResources.isEmpty()
                ? "Complete a hands-on mini project applying " + missingSkill.name() + "."
                : skillResources.get(0).getPracticeTask();

            items.add(new MissingSkillRoadmapDto(
                missingSkill.id(),
                missingSkill.name(),
                missingSkill.category(),
                primaryTask,
                resourceDtos
            ));
        }

        int progressPercentage = totalTasks == 0 ? 0 : (int) Math.round((completedTasks * 100.0) / totalTasks);
        return new LearningRoadmapDto(completedTasks, totalTasks, progressPercentage, items);
    }

    public static List<String> parseDepartments(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        return Arrays.stream(raw.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .distinct()
            .toList();
    }
}
