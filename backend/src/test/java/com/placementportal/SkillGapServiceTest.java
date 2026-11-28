package com.placementportal;

import com.placementportal.dto.EligibilityResultDto;
import com.placementportal.dto.SkillMatchDto;
import com.placementportal.entity.JobPosting;
import com.placementportal.entity.Skill;
import com.placementportal.entity.StudentProfile;
import com.placementportal.repository.LearningGoalProgressRepository;
import com.placementportal.repository.LearningResourceRepository;
import com.placementportal.service.SkillGapService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class SkillGapServiceTest {

    private final SkillGapService service = new SkillGapService(
        Mockito.mock(LearningResourceRepository.class),
        Mockito.mock(LearningGoalProgressRepository.class)
    );

    @Test
    void computesDemoSkillMatchProgressionAndNullForNoRequiredSkills() {
        Skill java = skill(1L, "Java", "Backend");
        Skill spring = skill(2L, "Spring Boot", "Backend");
        Skill mysql = skill(3L, "MySQL", "Database");
        Skill git = skill(4L, "Git", "Tooling");

        List<Skill> required = List.of(java, spring, mysql, git);

        SkillMatchDto initial = service.computeSkillMatch(required, Set.of(1L, 3L));
        assertThat(initial.matchPercentage()).isEqualTo(50);
        assertThat(initial.matchedCount()).isEqualTo(2);
        assertThat(initial.requiredCount()).isEqualTo(4);
        assertThat(initial.noRequiredSkills()).isFalse();
        assertThat(initial.matchedSkills()).extracting("name").containsExactly("Java", "MySQL");
        assertThat(initial.missingSkills()).extracting("name").containsExactly("Spring Boot", "Git");

        SkillMatchDto updated = service.computeSkillMatch(required, Set.of(1L, 2L, 3L));
        assertThat(updated.matchPercentage()).isEqualTo(75);
        assertThat(updated.matchedCount()).isEqualTo(3);
        assertThat(updated.missingSkills()).extracting("name").containsExactly("Git");

        SkillMatchDto emptyRequired = service.computeSkillMatch(List.of(), Set.of(1L, 3L));
        assertThat(emptyRequired.matchPercentage()).isNull();
        assertThat(emptyRequired.noRequiredSkills()).isTrue();
        assertThat(emptyRequired.explanation()).isEqualTo("No required skills specified.");
    }

    @Test
    void evaluatesEligibilityCriteriaSeparatelyFromSkills() {
        JobPosting posting = new JobPosting();
        posting.setMinCgpa(new BigDecimal("7.50"));
        posting.setEligibleDepartments("Computer Science, Information Technology");
        posting.setEligibleGraduationYear(2026);

        StudentProfile eligibleStudent = new StudentProfile();
        eligibleStudent.setCgpa(new BigDecimal("8.20"));
        eligibleStudent.setDepartment("Computer Science");
        eligibleStudent.setGraduationYear(2026);

        EligibilityResultDto pass = service.evaluateEligibility(posting, eligibleStudent);
        assertThat(pass.hasCriteria()).isTrue();
        assertThat(pass.eligible()).isTrue();
        assertThat(pass.checks()).hasSize(3).allMatch(c -> c.met());

        StudentProfile lowCgpa = new StudentProfile();
        lowCgpa.setCgpa(new BigDecimal("6.80"));
        lowCgpa.setDepartment("Mechanical");
        lowCgpa.setGraduationYear(2026);

        EligibilityResultDto fail = service.evaluateEligibility(posting, lowCgpa);
        assertThat(fail.eligible()).isFalse();
        assertThat(fail.checks()).filteredOn(c -> !c.met()).hasSize(2);
    }

    private Skill skill(Long id, String name, String category) {
        Skill s = new Skill();
        ReflectionTestUtils.setField(s, "id", id);
        s.setName(name);
        s.setCategory(category);
        return s;
    }
}
