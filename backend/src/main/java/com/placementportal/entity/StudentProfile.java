package com.placementportal.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "student_profiles")
public class StudentProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(length = 120)
    private String department;

    @Column(name = "graduation_year")
    private Integer graduationYear;

    @Column(precision = 4, scale = 2)
    private BigDecimal cgpa;

    @Column(length = 1000)
    private String bio;

    @Column(name = "photo_filename", length = 255)
    private String photoFilename;

    @Column(name = "photo_content_type", length = 100)
    private String photoContentType;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "photo_data", columnDefinition = "LONGBLOB")
    private byte[] photoData;

    @Column(name = "resume_filename", length = 255)
    private String resumeFilename;

    @Column(name = "resume_content_type", length = 100)
    private String resumeContentType;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "resume_data", columnDefinition = "LONGBLOB")
    private byte[] resumeData;

    @Column(name = "resume_updated_at")
    private Instant resumeUpdatedAt;

    @Column(name = "ats_score", precision = 5, scale = 2)
    private BigDecimal atsScore;

    @Column(name = "ats_grade", length = 10)
    private String atsGrade;

    @Column(name = "ats_report_json", columnDefinition = "TEXT")
    private String atsReportJson;

    @Column(name = "ats_analyzed_at")
    private Instant atsAnalyzedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    public Integer getGraduationYear() { return graduationYear; }
    public void setGraduationYear(Integer graduationYear) { this.graduationYear = graduationYear; }
    public BigDecimal getCgpa() { return cgpa; }
    public void setCgpa(BigDecimal cgpa) { this.cgpa = cgpa; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getPhotoFilename() { return photoFilename; }
    public void setPhotoFilename(String photoFilename) { this.photoFilename = photoFilename; }
    public String getPhotoContentType() { return photoContentType; }
    public void setPhotoContentType(String photoContentType) { this.photoContentType = photoContentType; }
    public byte[] getPhotoData() { return photoData; }
    public void setPhotoData(byte[] photoData) { this.photoData = photoData; }
    public String getResumeFilename() { return resumeFilename; }
    public void setResumeFilename(String resumeFilename) { this.resumeFilename = resumeFilename; }
    public String getResumeContentType() { return resumeContentType; }
    public void setResumeContentType(String resumeContentType) { this.resumeContentType = resumeContentType; }
    public byte[] getResumeData() { return resumeData; }
    public void setResumeData(byte[] resumeData) { this.resumeData = resumeData; }
    public Instant getResumeUpdatedAt() { return resumeUpdatedAt; }
    public void setResumeUpdatedAt(Instant resumeUpdatedAt) { this.resumeUpdatedAt = resumeUpdatedAt; }
    public BigDecimal getAtsScore() { return atsScore; }
    public void setAtsScore(BigDecimal atsScore) { this.atsScore = atsScore; }
    public String getAtsGrade() { return atsGrade; }
    public void setAtsGrade(String atsGrade) { this.atsGrade = atsGrade; }
    public String getAtsReportJson() { return atsReportJson; }
    public void setAtsReportJson(String atsReportJson) { this.atsReportJson = atsReportJson; }
    public Instant getAtsAnalyzedAt() { return atsAnalyzedAt; }
    public void setAtsAnalyzedAt(Instant atsAnalyzedAt) { this.atsAnalyzedAt = atsAnalyzedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
