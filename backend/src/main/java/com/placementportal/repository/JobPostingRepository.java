package com.placementportal.repository;

import com.placementportal.entity.JobPosting;
import com.placementportal.enums.PostingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobPostingRepository extends JpaRepository<JobPosting, Long> {
    List<JobPosting> findByStatusOrderByPublishedAtDescCreatedAtDesc(PostingStatus status);
    List<JobPosting> findByRecruiterIdOrderByCreatedAtDesc(Long recruiterId);
    long countByStatus(PostingStatus status);
    long countByCompanyProfileIdAndStatus(Long companyProfileId, PostingStatus status);
}
