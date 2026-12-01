package com.placementportal.repository;

import com.placementportal.entity.CompanyAlumniInsight;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CompanyAlumniInsightRepository extends JpaRepository<CompanyAlumniInsight, Long> {
    List<CompanyAlumniInsight> findByRecruiterIdOrderByCreatedAtDesc(Long recruiterId);
}
