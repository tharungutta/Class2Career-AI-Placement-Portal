package com.placementportal.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "skill_quiz_sessions")
public class SkillQuizSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_token", nullable = false, unique = true, length = 64)
    private String sessionToken;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    @Column(name = "question_keys_json", nullable = false, columnDefinition = "TEXT")
    private String questionKeysJson;

    @Column(nullable = false)
    private boolean submitted;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public String getSessionToken() { return sessionToken; }
    public void setSessionToken(String sessionToken) { this.sessionToken = sessionToken; }
    public User getStudent() { return student; }
    public void setStudent(User student) { this.student = student; }
    public Skill getSkill() { return skill; }
    public void setSkill(Skill skill) { this.skill = skill; }
    public String getQuestionKeysJson() { return questionKeysJson; }
    public void setQuestionKeysJson(String questionKeysJson) { this.questionKeysJson = questionKeysJson; }
    public boolean isSubmitted() { return submitted; }
    public void setSubmitted(boolean submitted) { this.submitted = submitted; }
    public Instant getCreatedAt() { return createdAt; }
}
