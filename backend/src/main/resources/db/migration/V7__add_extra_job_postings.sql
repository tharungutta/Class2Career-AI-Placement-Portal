INSERT INTO job_postings (
    recruiter_id, company_profile_id, title, company_name, posting_type,
    location, compensation, description, status, min_cgpa,
    eligible_departments, eligible_graduation_year, application_deadline,
    published_at, created_at, updated_at
)
SELECT
    cp.recruiter_id,
    cp.id,
    'Cloud & DevOps Engineer',
    cp.company_name,
    'JOB',
    'Hyderabad (Hybrid)',
    '14.0 LPA',
    'Automate Kubernetes container orchestration, multi-stage Docker builds, Linux server hardening, and GitHub Actions CI/CD delivery pipelines for high-availability settlement APIs.',
    'PUBLISHED',
    7.00,
    'Computer Science, Information Technology, Electronics, ECE',
    2026,
    TIMESTAMPADD(DAY, 16, CURRENT_DATE),
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6)
FROM company_profiles cp
WHERE cp.id = (
    SELECT c2.id
    FROM company_profiles c2
    ORDER BY CASE WHEN c2.company_name = 'Northstar Systems' THEN 0 ELSE 1 END, c2.id ASC
    LIMIT 1
)
AND NOT EXISTS (
    SELECT 1 FROM job_postings jp WHERE jp.title = 'Cloud & DevOps Engineer'
);

INSERT INTO posting_skills (posting_id, skill_id)
SELECT jp.id, s.id
FROM job_postings jp
JOIN skills s ON s.name IN ('Docker', 'Kubernetes', 'Linux', 'CI/CD', 'Git')
WHERE jp.title = 'Cloud & DevOps Engineer'
  AND NOT EXISTS (
      SELECT 1 FROM posting_skills ps WHERE ps.posting_id = jp.id AND ps.skill_id = s.id
  );

INSERT INTO job_postings (
    recruiter_id, company_profile_id, title, company_name, posting_type,
    location, compensation, description, status, min_cgpa,
    eligible_departments, eligible_graduation_year, application_deadline,
    published_at, created_at, updated_at
)
SELECT
    cp.recruiter_id,
    cp.id,
    'Backend API & Microservices Intern',
    cp.company_name,
    'INTERNSHIP',
    'Bengaluru (Hybrid)',
    '40,000 / month',
    'Build low-latency Spring Boot REST APIs, JPA/Hibernate persistence services, JUnit 5 integration test suites, and optimized MySQL reporting queries.',
    'PUBLISHED',
    7.00,
    'Computer Science, Information Technology, Electronics, ECE',
    2026,
    TIMESTAMPADD(DAY, 5, CURRENT_DATE),
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6)
FROM company_profiles cp
WHERE cp.id = (
    SELECT c2.id
    FROM company_profiles c2
    ORDER BY CASE WHEN c2.company_name = 'Kestrel FinTech' THEN 0 ELSE 1 END, c2.id ASC
    LIMIT 1
)
AND NOT EXISTS (
    SELECT 1 FROM job_postings jp WHERE jp.title = 'Backend API & Microservices Intern'
);

INSERT INTO posting_skills (posting_id, skill_id)
SELECT jp.id, s.id
FROM job_postings jp
JOIN skills s ON s.name IN ('Java', 'Spring Boot', 'Hibernate & JPA', 'REST APIs', 'JUnit 5', 'MySQL')
WHERE jp.title = 'Backend API & Microservices Intern'
  AND NOT EXISTS (
      SELECT 1 FROM posting_skills ps WHERE ps.posting_id = jp.id AND ps.skill_id = s.id
  );
