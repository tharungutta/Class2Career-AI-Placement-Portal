package com.placementportal.service;

import com.placementportal.dto.PlacementPolicyDto;
import com.placementportal.dto.StudentPolicyStatusDto;
import com.placementportal.entity.Application;
import com.placementportal.entity.JobPosting;
import com.placementportal.entity.PlacementPolicy;
import com.placementportal.enums.ApplicationStatus;
import com.placementportal.enums.PostingType;
import com.placementportal.exception.BadRequestException;
import com.placementportal.exception.ForbiddenException;
import com.placementportal.repository.ApplicationRepository;
import com.placementportal.repository.PlacementPolicyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class PlacementPolicyService {

    private static final String DEFAULT_KEY = "DEFAULT";
    private static final Pattern NUMBER_PATTERN = Pattern.compile("(\\d+(?:\\.\\d+)?)");

    private final PlacementPolicyRepository policyRepository;
    private final ApplicationRepository applicationRepository;

    public PlacementPolicyService(
        PlacementPolicyRepository policyRepository,
        ApplicationRepository applicationRepository
    ) {
        this.policyRepository = policyRepository;
        this.applicationRepository = applicationRepository;
    }

    @Transactional(readOnly = true)
    public PlacementPolicyDto getPolicy() {
        return toDto(getOrCreateEntity());
    }

    @Transactional
    public PlacementPolicyDto updatePolicy(PlacementPolicyDto req) {
        if (req.maxCoreOffers() < 1 || req.maxDreamOffers() < 0) {
            throw new BadRequestException("Offer limits must be positive.");
        }
        if (req.dreamCtcThresholdLpa() == null || req.dreamCtcThresholdLpa().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Dream CTC threshold must be greater than 0 LPA.");
        }
        if (req.upgradeMultiplier() == null || req.upgradeMultiplier().compareTo(BigDecimal.ONE) < 0) {
            throw new BadRequestException("Upgrade multiplier must be at least 1.0x.");
        }

        PlacementPolicy entity = policyRepository.findByPolicyKey(DEFAULT_KEY).orElseGet(PlacementPolicy::new);
        entity.setPolicyKey(DEFAULT_KEY);
        entity.setLockAfterSelection(req.lockAfterSelection());
        entity.setMaxCoreOffers(req.maxCoreOffers());
        entity.setMaxDreamOffers(req.maxDreamOffers());
        entity.setDreamCtcThresholdLpa(req.dreamCtcThresholdLpa().setScale(2, RoundingMode.HALF_UP));
        entity.setUpgradeMultiplier(req.upgradeMultiplier().setScale(2, RoundingMode.HALF_UP));
        return toDto(policyRepository.save(entity));
    }

    @Transactional(readOnly = true)
    public StudentPolicyStatusDto getStudentPolicyStatus(Long studentId) {
        PlacementPolicy policy = getOrCreateEntity();
        List<Application> selected = applicationRepository.findByStudentIdWithPosting(studentId)
            .stream()
            .filter(a -> a.getStatus() == ApplicationStatus.SELECTED)
            .toList();

        BigDecimal highestLpa = selected.stream()
            .map(a -> parseLpa(a.getPosting()))
            .filter(val -> val != null && val.compareTo(BigDecimal.ZERO) > 0)
            .max(BigDecimal::compareTo)
            .orElse(null);

        BigDecimal minNextLpa = computeMinUpgradeLpa(policy, highestLpa);
        boolean locked = policy.isLockAfterSelection() && !selected.isEmpty();

        String summary;
        if (selected.isEmpty()) {
            summary = "Eligible for campus drives under active policy (Core cap "
                + policy.getMaxCoreOffers() + ", Dream >= " + policy.getDreamCtcThresholdLpa() + " LPA).";
        } else if (!policy.isLockAfterSelection()) {
            summary = "You hold " + selected.size() + " offer(s). Standard policy locking is currently relaxed by the placement cell.";
        } else if (selected.size() >= policy.getMaxCoreOffers() + policy.getMaxDreamOffers()) {
            summary = "Maximum offer cap reached (" + selected.size() + " selected offers). New applications are locked.";
        } else {
            summary = "Selected offer active" + (highestLpa != null ? " (" + highestLpa + " LPA)" : "")
                + ". Upgrade applications require >= " + minNextLpa + " LPA.";
        }

        return new StudentPolicyStatusDto(
            toDto(policy),
            selected.size(),
            highestLpa,
            locked,
            minNextLpa,
            summary
        );
    }

    @Transactional(readOnly = true)
    public void assertStudentCanApply(Long studentId, JobPosting targetPosting) {
        PlacementPolicy policy = getOrCreateEntity();
        List<Application> selected = applicationRepository.findByStudentIdWithPosting(studentId)
            .stream()
            .filter(a -> a.getStatus() == ApplicationStatus.SELECTED)
            .toList();

        if (selected.isEmpty()) {
            return;
        }

        int totalCap = policy.getMaxCoreOffers() + policy.getMaxDreamOffers();
        if (selected.size() >= totalCap) {
            throw new ForbiddenException(
                "Placement policy limit reached: You already hold " + selected.size()
                    + " final offer(s) (maximum allowed: " + totalCap + ")."
            );
        }

        if (!policy.isLockAfterSelection()) {
            return;
        }

        BigDecimal highestExistingLpa = selected.stream()
            .map(a -> parseLpa(a.getPosting()))
            .filter(val -> val != null && val.compareTo(BigDecimal.ZERO) > 0)
            .max(BigDecimal::compareTo)
            .orElse(null);

        BigDecimal minRequiredLpa = computeMinUpgradeLpa(policy, highestExistingLpa);
        BigDecimal targetLpa = parseLpa(targetPosting);

        if (targetPosting.getPostingType() == PostingType.INTERNSHIP && highestExistingLpa != null) {
            throw new ForbiddenException(
                "Placement policy lock: Placed students holding full-time/selected offers cannot apply for internships."
            );
        }

        if (targetLpa != null && targetLpa.compareTo(minRequiredLpa) < 0) {
            throw new ForbiddenException(
                "Placement policy lock: Your current selected offer requires an upgrade to at least "
                    + minRequiredLpa + " LPA (this role lists " + targetLpa + " LPA)."
            );
        }

        if (targetLpa == null && highestExistingLpa != null) {
            throw new ForbiddenException(
                "Placement policy lock: You already hold a selected offer (" + highestExistingLpa
                    + " LPA). Target roles must explicitly qualify for Dream tier (>= " + minRequiredLpa + " LPA)."
            );
        }
    }

    private BigDecimal computeMinUpgradeLpa(PlacementPolicy policy, BigDecimal highestExistingLpa) {
        BigDecimal dreamFloor = policy.getDreamCtcThresholdLpa();
        if (highestExistingLpa == null) {
            return dreamFloor;
        }
        BigDecimal multiplied = highestExistingLpa.multiply(policy.getUpgradeMultiplier()).setScale(2, RoundingMode.HALF_UP);
        return multiplied.max(dreamFloor);
    }

    /**
     * Parses CTC in LPA from compensation strings such as "12 LPA", "14 - 18 LPA", or "INR 10.5 LPA".
     * Returns null when compensation is monthly stipend ("/month") or unparseable.
     */
    public static BigDecimal parseLpa(JobPosting posting) {
        if (posting == null || posting.getCompensation() == null) {
            return null;
        }
        String text = posting.getCompensation().trim().toLowerCase();
        if (text.isEmpty() || text.contains("/mo") || text.contains("month") || text.contains("stipend")) {
            return null;
        }
        Matcher m = NUMBER_PATTERN.matcher(text);
        BigDecimal best = null;
        while (m.find()) {
            try {
                BigDecimal val = new BigDecimal(m.group(1));
                if (best == null || val.compareTo(best) > 0) {
                    best = val;
                }
            } catch (NumberFormatException ignored) {
                // Skip invalid number fragment
            }
        }
        if (best != null && best.compareTo(BigDecimal.valueOf(1000)) >= 0) {
            // Looks like an annual rupee figure (e.g. 1200000 -> 12 LPA)
            return best.divide(BigDecimal.valueOf(100000), 2, RoundingMode.HALF_UP);
        }
        return best;
    }

    private PlacementPolicy getOrCreateEntity() {
        return policyRepository.findByPolicyKey(DEFAULT_KEY).orElseGet(() -> {
            PlacementPolicy fallback = new PlacementPolicy();
            fallback.setPolicyKey(DEFAULT_KEY);
            return fallback;
        });
    }

    public static PlacementPolicyDto toDto(PlacementPolicy entity) {
        return new PlacementPolicyDto(
            entity.isLockAfterSelection(),
            entity.getMaxCoreOffers(),
            entity.getMaxDreamOffers(),
            entity.getDreamCtcThresholdLpa(),
            entity.getUpgradeMultiplier(),
            entity.getUpdatedAt()
        );
    }
}
