package com.placementportal.repository;

import com.placementportal.entity.ApplicationStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ApplicationStatusHistoryRepository extends JpaRepository<ApplicationStatusHistory, Long> {
    @Query("SELECT h FROM ApplicationStatusHistory h JOIN FETCH h.changedBy WHERE h.application.id IN :applicationIds ORDER BY h.changedAt ASC, h.id ASC")
    List<ApplicationStatusHistory> findByApplicationIdInWithActor(@Param("applicationIds") List<Long> applicationIds);

    @Query("SELECT h FROM ApplicationStatusHistory h JOIN FETCH h.changedBy WHERE h.application.id = :applicationId ORDER BY h.changedAt ASC, h.id ASC")
    List<ApplicationStatusHistory> findByApplicationIdWithActor(@Param("applicationId") Long applicationId);
}
