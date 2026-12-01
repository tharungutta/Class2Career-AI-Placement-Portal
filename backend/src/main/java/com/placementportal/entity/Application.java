package com.placementportal.entity;

import com.placementportal.enums.ApplicationStatus;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "applications", uniqueConstraints = {
    @UniqueConstraint(name = "uk_applications_student_posting", columnNames = {"student_id", "posting_id"})
})
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "posting_id", nullable = false)
    private JobPosting posting;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ApplicationStatus status;

    @Column(name = "cover_note", length = 1000)
    private String coverNote;

    @Column(name = "dsa_score")
    private Integer dsaScore;

    @Column(name = "system_design_score")
    private Integer systemDesignScore;

    @Column(name = "hr_score")
    private Integer hrScore;

    @Column(name = "evaluation_summary", length = 500)
    private String evaluationSummary;

    @Column(name = "current_round_index", nullable = false)
    private int currentRoundIndex;

    @Column(name = "applied_at", nullable = false, updatable = false)
    private Instant appliedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (this.appliedAt == null) {
            this.appliedAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public JobPosting getPosting() { return posting; }
    public void setPosting(JobPosting posting) { this.posting = posting; }
    public User getStudent() { return student; }
    public void setStudent(User student) { this.student = student; }
    public ApplicationStatus getStatus() { return status; }
    public void setStatus(ApplicationStatus status) { this.status = status; }
    public String getCoverNote() { return coverNote; }
    public void setCoverNote(String coverNote) { this.coverNote = coverNote; }
    public Integer getDsaScore() { return dsaScore; }
    public void setDsaScore(Integer dsaScore) { this.dsaScore = dsaScore; }
    public Integer getSystemDesignScore() { return systemDesignScore; }
    public void setSystemDesignScore(Integer systemDesignScore) { this.systemDesignScore = systemDesignScore; }
    public Integer getHrScore() { return hrScore; }
    public void setHrScore(Integer hrScore) { this.hrScore = hrScore; }
    public String getEvaluationSummary() { return evaluationSummary; }
    public void setEvaluationSummary(String evaluationSummary) { this.evaluationSummary = evaluationSummary; }
    public int getCurrentRoundIndex() { return currentRoundIndex; }
    public void setCurrentRoundIndex(int currentRoundIndex) { this.currentRoundIndex = currentRoundIndex; }
    public Instant getAppliedAt() { return appliedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
