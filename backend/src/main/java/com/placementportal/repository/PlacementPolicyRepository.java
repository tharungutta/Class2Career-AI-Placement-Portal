package com.placementportal.repository;

import com.placementportal.entity.PlacementPolicy;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PlacementPolicyRepository extends JpaRepository<PlacementPolicy, Long> {
    Optional<PlacementPolicy> findByPolicyKey(String policyKey);
}
