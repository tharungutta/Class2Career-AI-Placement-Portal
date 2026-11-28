package com.placementportal.repository;

import com.placementportal.entity.CompanyProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CompanyProfileRepository extends JpaRepository<CompanyProfile, Long> {
    Optional<CompanyProfile> findByRecruiterId(Long recruiterId);
    List<CompanyProfile> findAllByOrderByCompanyNameAsc();
}
