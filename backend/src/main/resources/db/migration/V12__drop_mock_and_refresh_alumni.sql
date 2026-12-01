DROP TABLE IF EXISTS mock_interview_sessions;

INSERT INTO company_alumni_insights (
    recruiter_id, author_id, author_name, graduation_year, senior_role,
    insight_type, round_details, resume_tips, referral_available, created_at
)
SELECT
    cp.recruiter_id,
    cp.recruiter_id,
    CONCAT(cp.company_name, ' Alumni — Ananya Sharma'),
    2024,
    'Senior Product Engineer',
    'RESUME_TIP',
    'Shortlisting screens heavily weight clean 1-page ATS formatting, exact tech-stack alignment (Spring Boot / React / TypeScript / Docker), and 2-3 quantified internship or capstone engineering bullets rather than generic course lists.',
    'Put verified skills near the top and quantify impact (e.g., "Cut query time by 45% using composite indexing").',
    FALSE,
    CURRENT_TIMESTAMP
FROM company_profiles cp
WHERE NOT EXISTS (
    SELECT 1 FROM company_alumni_insights ai
    WHERE ai.recruiter_id = cp.recruiter_id AND ai.insight_type = 'RESUME_TIP'
);

INSERT INTO company_alumni_insights (
    recruiter_id, author_id, author_name, graduation_year, senior_role,
    insight_type, round_details, resume_tips, referral_available, created_at
)
SELECT
    cp.recruiter_id,
    cp.recruiter_id,
    CONCAT(cp.company_name, ' Alumni — Vikram Nair'),
    2023,
    'Platform & Cloud Associate',
    'DOMAIN_QA',
    'Common domain questions revolve around ACID vs BASE trade-offs, JWT stateless authentication, Docker multi-stage builds, and schema migrations (Flyway). Seniors review portfolios before referring for off-cycle openings.',
    'Prepare crisp 2-minute walkthroughs of your database schema and authentication security flow before requesting a referral.',
    TRUE,
    CURRENT_TIMESTAMP
FROM company_profiles cp
WHERE NOT EXISTS (
    SELECT 1 FROM company_alumni_insights ai
    WHERE ai.recruiter_id = cp.recruiter_id AND ai.insight_type = 'DOMAIN_QA'
);
