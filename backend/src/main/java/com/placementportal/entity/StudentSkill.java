package com.placementportal.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "student_skills", uniqueConstraints = {
    @UniqueConstraint(name = "uk_student_skills_pair", columnNames = {"student_profile_id", "skill_id"})
})
public class StudentSkill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_profile_id", nullable = false)
    private StudentProfile studentProfile;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    @Column(name = "verified", nullable = false)
    private boolean verified;

    @Column(name = "last_quiz_score")
    private Integer lastQuizScore;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public StudentProfile getStudentProfile() { return studentProfile; }
    public void setStudentProfile(StudentProfile studentProfile) { this.studentProfile = studentProfile; }
    public Skill getSkill() { return skill; }
    public void setSkill(Skill skill) { this.skill = skill; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public Integer getLastQuizScore() { return lastQuizScore; }
    public void setLastQuizScore(Integer lastQuizScore) { this.lastQuizScore = lastQuizScore; }
    public Instant getCreatedAt() { return createdAt; }
}
