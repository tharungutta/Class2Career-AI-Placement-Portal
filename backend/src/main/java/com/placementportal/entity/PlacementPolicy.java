package com.placementportal.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "placement_policy")
public class PlacementPolicy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "policy_key", nullable = false, unique = true, length = 40)
    private String policyKey = "DEFAULT";

    @Column(name = "lock_after_selection", nullable = false)
    private boolean lockAfterSelection = true;

    @Column(name = "max_core_offers", nullable = false)
    private int maxCoreOffers = 1;

    @Column(name = "max_dream_offers", nullable = false)
    private int maxDreamOffers = 1;

    @Column(name = "dream_ctc_threshold_lpa", nullable = false, precision = 6, scale = 2)
    private BigDecimal dreamCtcThresholdLpa = BigDecimal.valueOf(10.00);

    @Column(name = "upgrade_multiplier", nullable = false, precision = 4, scale = 2)
    private BigDecimal upgradeMultiplier = BigDecimal.valueOf(1.50);

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PrePersist
    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getPolicyKey() { return policyKey; }
    public void setPolicyKey(String policyKey) { this.policyKey = policyKey; }
    public boolean isLockAfterSelection() { return lockAfterSelection; }
    public void setLockAfterSelection(boolean lockAfterSelection) { this.lockAfterSelection = lockAfterSelection; }
    public int getMaxCoreOffers() { return maxCoreOffers; }
    public void setMaxCoreOffers(int maxCoreOffers) { this.maxCoreOffers = maxCoreOffers; }
    public int getMaxDreamOffers() { return maxDreamOffers; }
    public void setMaxDreamOffers(int maxDreamOffers) { this.maxDreamOffers = maxDreamOffers; }
    public BigDecimal getDreamCtcThresholdLpa() { return dreamCtcThresholdLpa; }
    public void setDreamCtcThresholdLpa(BigDecimal dreamCtcThresholdLpa) { this.dreamCtcThresholdLpa = dreamCtcThresholdLpa; }
    public BigDecimal getUpgradeMultiplier() { return upgradeMultiplier; }
    public void setUpgradeMultiplier(BigDecimal upgradeMultiplier) { this.upgradeMultiplier = upgradeMultiplier; }
    public Instant getUpdatedAt() { return updatedAt; }
}
