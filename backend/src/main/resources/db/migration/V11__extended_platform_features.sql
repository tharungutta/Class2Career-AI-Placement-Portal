ALTER TABLE skill_test_attempts ADD COLUMN auto_submitted_reason VARCHAR(300) NULL;
ALTER TABLE skill_test_attempts ADD COLUMN proctoring_events_json TEXT NULL;
ALTER TABLE skill_test_attempts ADD COLUMN admin_override_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE skill_test_attempts ADD COLUMN override_note VARCHAR(300) NULL;
ALTER TABLE skill_test_attempts ADD COLUMN violation_count INT NOT NULL DEFAULT 0;

CREATE TABLE placement_policy (
    id BIGINT NOT NULL AUTO_INCREMENT,
    policy_key VARCHAR(40) NOT NULL,
    lock_after_selection BOOLEAN NOT NULL DEFAULT TRUE,
    max_core_offers INT NOT NULL DEFAULT 1,
    max_dream_offers INT NOT NULL DEFAULT 1,
    dream_ctc_threshold_lpa DECIMAL(6,2) NOT NULL DEFAULT 10.00,
    upgrade_multiplier DECIMAL(4,2) NOT NULL DEFAULT 1.50,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_placement_policy_key UNIQUE (policy_key)
);

INSERT INTO placement_policy (
    policy_key, lock_after_selection, max_core_offers, max_dream_offers,
    dream_ctc_threshold_lpa, upgrade_multiplier, updated_at
) VALUES (
    'DEFAULT', TRUE, 1, 1, 10.00, 1.50, CURRENT_TIMESTAMP
);

CREATE TABLE company_alumni_insights (
    id BIGINT NOT NULL AUTO_INCREMENT,
    recruiter_id BIGINT NOT NULL,
    author_id BIGINT NOT NULL,
    author_name VARCHAR(120) NOT NULL,
    graduation_year INT NULL,
    senior_role VARCHAR(160) NOT NULL,
    insight_type VARCHAR(30) NOT NULL,
    round_details TEXT NOT NULL,
    resume_tips VARCHAR(500),
    referral_available BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_alumni_recruiter FOREIGN KEY (recruiter_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_alumni_author FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_alumni_recruiter ON company_alumni_insights (recruiter_id, created_at);

INSERT INTO company_alumni_insights (
    recruiter_id, author_id, author_name, graduation_year, senior_role,
    insight_type, round_details, resume_tips, referral_available, created_at
)
SELECT
    cp.recruiter_id,
    cp.recruiter_id,
    CONCAT(cp.company_name, ' Alumni — Rohan Kulkarni'),
    2025,
    'Software Development Engineer',
    'INTERVIEW_EXPERIENCE',
    'Online Assessment had 2 medium DSA questions (sliding window & graph BFS) + 10 SQL queries. Technical Round 1 tested Java collections, REST idempotency, and debugging slow MySQL joins. Final HM round covered ownership and production edge cases.',
    'Highlight measurable API latency/throughput wins and include GitHub links with clean READMEs.',
    TRUE,
    CURRENT_TIMESTAMP
FROM company_profiles cp;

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
    'Shortlisting screens heavily weight clean 1-page ATS formatting, exact tech-stack alignment (Spring Boot / React / TypeScript / Docker), and 2–3 quantified internship or capstone engineering bullets rather than generic course lists.',
    'Put verified skills near the top and quantify impact (e.g., "Cut query time by 45% using composite indexing").',
    FALSE,
    CURRENT_TIMESTAMP
FROM company_profiles cp;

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
FROM company_profiles cp;
