package com.placementportal.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "skill_test_attempts")
public class SkillTestAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    @Column(nullable = false)
    private int score;

    @Column(name = "total_questions", nullable = false)
    private int totalQuestions;

    @Column(nullable = false)
    private boolean passed;

    @Column(name = "served_question_keys", columnDefinition = "TEXT")
    private String servedQuestionKeys;

    @Column(name = "missed_topics_json", columnDefinition = "TEXT")
    private String missedTopicsJson;

    @Column(name = "cooldown_until")
    private Instant cooldownUntil;

    @Column(name = "auto_submitted_reason", length = 300)
    private String autoSubmittedReason;

    @Column(name = "proctoring_events_json", columnDefinition = "TEXT")
    private String proctoringEventsJson;

    @Column(name = "admin_override_verified", nullable = false)
    private boolean adminOverrideVerified;

    @Column(name = "override_note", length = 300)
    private String overrideNote;

    @Column(name = "violation_count", nullable = false)
    private int violationCount;

    @Column(name = "attempted_at", nullable = false, updatable = false)
    private Instant attemptedAt;

    @PrePersist
    void onCreate() {
        if (this.attemptedAt == null) {
            this.attemptedAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public User getStudent() { return student; }
    public void setStudent(User student) { this.student = student; }
    public Skill getSkill() { return skill; }
    public void setSkill(Skill skill) { this.skill = skill; }
    public int getScore() { return score; }
    public void setScore(int score) { this.score = score; }
    public int getTotalQuestions() { return totalQuestions; }
    public void setTotalQuestions(int totalQuestions) { this.totalQuestions = totalQuestions; }
    public boolean isPassed() { return passed; }
    public void setPassed(boolean passed) { this.passed = passed; }
    public String getServedQuestionKeys() { return servedQuestionKeys; }
    public void setServedQuestionKeys(String servedQuestionKeys) { this.servedQuestionKeys = servedQuestionKeys; }
    public String getMissedTopicsJson() { return missedTopicsJson; }
    public void setMissedTopicsJson(String missedTopicsJson) { this.missedTopicsJson = missedTopicsJson; }
    public Instant getCooldownUntil() { return cooldownUntil; }
    public void setCooldownUntil(Instant cooldownUntil) { this.cooldownUntil = cooldownUntil; }
    public String getAutoSubmittedReason() { return autoSubmittedReason; }
    public void setAutoSubmittedReason(String autoSubmittedReason) { this.autoSubmittedReason = autoSubmittedReason; }
    public String getProctoringEventsJson() { return proctoringEventsJson; }
    public void setProctoringEventsJson(String proctoringEventsJson) { this.proctoringEventsJson = proctoringEventsJson; }
    public boolean isAdminOverrideVerified() { return adminOverrideVerified; }
    public void setAdminOverrideVerified(boolean adminOverrideVerified) { this.adminOverrideVerified = adminOverrideVerified; }
    public String getOverrideNote() { return overrideNote; }
    public void setOverrideNote(String overrideNote) { this.overrideNote = overrideNote; }
    public int getViolationCount() { return violationCount; }
    public void setViolationCount(int violationCount) { this.violationCount = violationCount; }
    public Instant getAttemptedAt() { return attemptedAt; }
}
