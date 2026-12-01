package com.placementportal.service;

import com.placementportal.dto.AlumniInsightDto;
import com.placementportal.dto.CompanyProfileDto;
import com.placementportal.dto.CreateAlumniInsightRequest;
import com.placementportal.entity.CompanyAlumniInsight;
import com.placementportal.entity.CompanyProfile;
import com.placementportal.entity.JobPosting;
import com.placementportal.entity.User;
import com.placementportal.enums.PostingStatus;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.CompanyAlumniInsightRepository;
import com.placementportal.repository.CompanyProfileRepository;
import com.placementportal.repository.JobPostingRepository;
import com.placementportal.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class CompanyService {

    private final CompanyProfileRepository companyProfileRepository;
    private final JobPostingRepository jobPostingRepository;
    private final CompanyAlumniInsightRepository alumniInsightRepository;
    private final UserRepository userRepository;

    @Autowired
    public CompanyService(
        CompanyProfileRepository companyProfileRepository,
        JobPostingRepository jobPostingRepository,
        CompanyAlumniInsightRepository alumniInsightRepository,
        UserRepository userRepository
    ) {
        this.companyProfileRepository = companyProfileRepository;
        this.jobPostingRepository = jobPostingRepository;
        this.alumniInsightRepository = alumniInsightRepository;
        this.userRepository = userRepository;
    }

    public CompanyService(
        CompanyProfileRepository companyProfileRepository,
        JobPostingRepository jobPostingRepository
    ) {
        this(companyProfileRepository, jobPostingRepository, null, null);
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

    @Transactional(readOnly = true)
    public List<AlumniInsightDto> listCompanyInsights(Long recruiterId) {
        if (alumniInsightRepository == null) {
            return List.of();
        }
        return alumniInsightRepository.findByRecruiterIdOrderByCreatedAtDesc(recruiterId)
            .stream()
            .map(CompanyService::toInsightDto)
            .toList();
    }

    @Transactional
    public AlumniInsightDto createInsight(Long recruiterId, Long authorId, CreateAlumniInsightRequest request) {
        User recruiter = userRepository.findById(recruiterId)
            .orElseThrow(() -> new ResourceNotFoundException("Partner company not found"));
        User author = userRepository.findById(authorId)
            .orElseThrow(() -> new ResourceNotFoundException("User account not found"));

        CompanyAlumniInsight insight = new CompanyAlumniInsight();
        insight.setRecruiter(recruiter);
        insight.setAuthor(author);
        insight.setAuthorName(author.getFullName());
        insight.setGraduationYear(request.graduationYear());
        insight.setCurrentRole(request.currentRole().trim());
        insight.setInsightType(request.insightType().trim().toUpperCase());
        insight.setRoundDetails(request.roundDetails().trim());
        insight.setResumeTips(request.resumeTips() != null && !request.resumeTips().isBlank()
            ? request.resumeTips().trim()
            : null);
        insight.setReferralAvailable(request.referralAvailable());

        return toInsightDto(alumniInsightRepository.save(insight));
    }

    public static AlumniInsightDto toInsightDto(CompanyAlumniInsight item) {
        return new AlumniInsightDto(
            item.getId(),
            item.getRecruiter().getId(),
            item.getAuthorName(),
            item.getGraduationYear(),
            item.getCurrentRole(),
            item.getInsightType(),
            item.getRoundDetails(),
            item.getResumeTips(),
            item.isReferralAvailable(),
            item.getCreatedAt()
        );
    }
}
