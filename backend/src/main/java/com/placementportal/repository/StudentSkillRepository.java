package com.placementportal.repository;

import com.placementportal.entity.StudentSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface StudentSkillRepository extends JpaRepository<StudentSkill, Long> {
    @Query("SELECT ss FROM StudentSkill ss JOIN FETCH ss.skill WHERE ss.studentProfile.id = :profileId ORDER BY ss.skill.name ASC")
    List<StudentSkill> findByStudentProfileIdWithSkill(@Param("profileId") Long profileId);

    @Query("SELECT ss FROM StudentSkill ss JOIN FETCH ss.skill JOIN FETCH ss.studentProfile sp WHERE sp.user.id IN :userIds")
    List<StudentSkill> findByStudentUserIdInWithSkill(@Param("userIds") List<Long> userIds);

    @Modifying
    @Query("DELETE FROM StudentSkill ss WHERE ss.studentProfile.id = :profileId")
    void deleteByStudentProfileId(@Param("profileId") Long profileId);
}
