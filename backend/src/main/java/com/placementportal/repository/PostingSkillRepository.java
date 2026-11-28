package com.placementportal.repository;

import com.placementportal.entity.PostingSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PostingSkillRepository extends JpaRepository<PostingSkill, Long> {
    @Query("SELECT ps FROM PostingSkill ps JOIN FETCH ps.skill WHERE ps.posting.id = :postingId ORDER BY ps.skill.name ASC")
    List<PostingSkill> findByPostingIdWithSkill(@Param("postingId") Long postingId);

    @Query("SELECT ps FROM PostingSkill ps JOIN FETCH ps.skill WHERE ps.posting.id IN :postingIds ORDER BY ps.skill.name ASC")
    List<PostingSkill> findByPostingIdInWithSkill(@Param("postingIds") List<Long> postingIds);

    @Modifying
    @Query("DELETE FROM PostingSkill ps WHERE ps.posting.id = :postingId")
    void deleteByPostingId(@Param("postingId") Long postingId);
}
