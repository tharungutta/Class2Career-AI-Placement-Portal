package com.placementportal.repository;

import com.placementportal.entity.Application;
import com.placementportal.enums.ApplicationStatus;
import com.placementportal.enums.PostingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    boolean existsByStudentIdAndPostingId(Long studentId, Long postingId);
    boolean existsByStudentIdAndPostingRecruiterId(Long studentId, Long recruiterId);
    Optional<Application> findByStudentIdAndPostingId(Long studentId, Long postingId);

    @Query("SELECT a.posting.id FROM Application a WHERE a.student.id = :studentId")
    List<Long> findAppliedPostingIdsByStudentId(@Param("studentId") Long studentId);

    @Query("SELECT a FROM Application a JOIN FETCH a.posting p WHERE a.student.id = :studentId ORDER BY a.appliedAt DESC")
    List<Application> findByStudentIdWithPosting(@Param("studentId") Long studentId);

    @Query("SELECT a FROM Application a JOIN FETCH a.student s WHERE a.posting.id = :postingId ORDER BY a.appliedAt DESC")
    List<Application> findByPostingIdWithStudent(@Param("postingId") Long postingId);

    @Query("SELECT a FROM Application a JOIN FETCH a.posting p JOIN FETCH a.student s WHERE p.status = :status")
    List<Application> findByPostingStatusWithPostingAndStudent(@Param("status") PostingStatus status);

    @Query("SELECT a FROM Application a JOIN FETCH a.posting p JOIN FETCH a.student s ORDER BY a.appliedAt DESC")
    List<Application> findAllWithPostingAndStudent();

    long countByPostingId(Long postingId);
    long countByStatus(ApplicationStatus status);

    @Query("SELECT a.posting.id, COUNT(a) FROM Application a WHERE a.posting.id IN :postingIds GROUP BY a.posting.id")
    List<Object[]> countByPostingIds(@Param("postingIds") List<Long> postingIds);
}
