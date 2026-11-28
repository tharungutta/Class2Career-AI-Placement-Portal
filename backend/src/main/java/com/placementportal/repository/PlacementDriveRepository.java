package com.placementportal.repository;

import com.placementportal.entity.PlacementDrive;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface PlacementDriveRepository extends JpaRepository<PlacementDrive, Long> {
    @Query("SELECT d FROM PlacementDrive d JOIN FETCH d.posting p WHERE d.driveDate >= :from ORDER BY d.driveDate ASC")
    List<PlacementDrive> findUpcomingWithPosting(@Param("from") Instant from);

    @Query("SELECT d FROM PlacementDrive d JOIN FETCH d.posting p ORDER BY d.driveDate ASC")
    List<PlacementDrive> findAllWithPostingOrderByDriveDateAsc();

    @Query("SELECT d FROM PlacementDrive d JOIN FETCH d.posting p WHERE d.recruiter.id = :recruiterId ORDER BY d.driveDate ASC")
    List<PlacementDrive> findByRecruiterIdWithPosting(@Param("recruiterId") Long recruiterId);
}
