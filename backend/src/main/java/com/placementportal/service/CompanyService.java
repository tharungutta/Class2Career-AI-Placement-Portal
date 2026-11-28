package com.placementportal.service;

import com.placementportal.dto.CompanyProfileDto;
import com.placementportal.entity.CompanyProfile;
import com.placementportal.entity.JobPosting;
import com.placementportal.enums.PostingStatus;
import com.placementportal.repository.CompanyProfileRepository;
import com.placementportal.repository.JobPostingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class CompanyService {

    private final CompanyProfileRepository companyProfileRepository;
    private final JobPostingRepository jobPostingRepository;

    public CompanyService(
        CompanyProfileRepository companyProfileRepository,
        JobPostingRepository jobPostingRepository
    ) {
        this.companyProfileRepository = companyProfileRepository;
        this.jobPostingRepository = jobPostingRepository;
    }

    @Transactional(readOnly = true)
    public List<CompanyProfileDto> listCompanyDirectory() {
        List<CompanyProfile> companies = companyProfileRepository.findAllByOrderByCompanyNameAsc();
        List<JobPosting> published = jobPostingRepository
            .findByStatusOrderByPublishedAtDescCreatedAtDesc(PostingStatus.PUBLISHED);

        Map<Long, List<JobPosting>> postingsByCompanyId = published.stream()
            .filter(p -> p.getCompanyProfile() != null)
            .collect(Collectors.groupingBy(p -> p.getCompanyProfile().getId()));

        return companies.stream()
            .map(company -> {
                List<JobPosting> active = postingsByCompanyId.getOrDefault(company.getId(), List.of());
                List<String> activeRoles = active.stream().map(JobPosting::getTitle).toList();
                return RecruiterService.toCompanyDto(company, active.size(), activeRoles);
            })
            .toList();
    }
}
