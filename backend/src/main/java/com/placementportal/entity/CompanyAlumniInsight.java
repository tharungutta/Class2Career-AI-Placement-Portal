package com.placementportal.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "company_alumni_insights")
public class CompanyAlumniInsight {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recruiter_id", nullable = false)
    private User recruiter;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(name = "author_name", nullable = false, length = 120)
    private String authorName;

    @Column(name = "graduation_year")
    private Integer graduationYear;

    @Column(name = "senior_role", nullable = false, length = 160)
    private String currentRole;

    @Column(name = "insight_type", nullable = false, length = 30)
    private String insightType;

    @Column(name = "round_details", nullable = false, columnDefinition = "TEXT")
    private String roundDetails;

    @Column(name = "resume_tips", length = 500)
    private String resumeTips;

    @Column(name = "referral_available", nullable = false)
    private boolean referralAvailable;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public User getRecruiter() { return recruiter; }
    public void setRecruiter(User recruiter) { this.recruiter = recruiter; }
    public User getAuthor() { return author; }
    public void setAuthor(User author) { this.author = author; }
    public String getAuthorName() { return authorName; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }
    public Integer getGraduationYear() { return graduationYear; }
    public void setGraduationYear(Integer graduationYear) { this.graduationYear = graduationYear; }
    public String getCurrentRole() { return currentRole; }
    public void setCurrentRole(String currentRole) { this.currentRole = currentRole; }
    public String getInsightType() { return insightType; }
    public void setInsightType(String insightType) { this.insightType = insightType; }
    public String getRoundDetails() { return roundDetails; }
    public void setRoundDetails(String roundDetails) { this.roundDetails = roundDetails; }
    public String getResumeTips() { return resumeTips; }
    public void setResumeTips(String resumeTips) { this.resumeTips = resumeTips; }
    public boolean isReferralAvailable() { return referralAvailable; }
    public void setReferralAvailable(boolean referralAvailable) { this.referralAvailable = referralAvailable; }
    public Instant getCreatedAt() { return createdAt; }
}
