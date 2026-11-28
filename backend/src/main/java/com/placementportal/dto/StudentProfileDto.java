package com.placementportal.dto;

import java.math.BigDecimal;
import java.util.List;

public record StudentProfileDto(
    Long userId,
    String fullName,
    String email,
    String department,
    Integer graduationYear,
    BigDecimal cgpa,
    String bio,
    List<SkillDto> skills
) {}
