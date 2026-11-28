INSERT INTO job_postings (
    recruiter_id, company_profile_id, title, company_name, posting_type,
    location, compensation, description, status, min_cgpa,
    eligible_departments, eligible_graduation_year, application_deadline,
    published_at, created_at, updated_at
)
SELECT
    cp.recruiter_id,
    cp.id,
    'Full-Stack Product Engineer (Early Cohort)',
    cp.company_name,
    'JOB',
    'Pune (Hybrid)',
    '13.5 LPA',
    'Build customer-facing fintech workflows with React and TypeScript backed by Spring Boot APIs and MySQL.',
    'PUBLISHED',
    7.50,
    'Computer Science, Information Technology, Electronics, ECE',
    2026,
    TIMESTAMPADD(DAY, -2, CURRENT_DATE),
    TIMESTAMPADD(DAY, -16, CURRENT_TIMESTAMP(6)),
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
    SELECT 1 FROM job_postings jp WHERE jp.title = 'Full-Stack Product Engineer (Early Cohort)'
);

INSERT INTO posting_skills (posting_id, skill_id)
SELECT jp.id, s.id
FROM job_postings jp
JOIN skills s ON s.name IN ('React', 'TypeScript', 'REST APIs', 'Spring Boot', 'MySQL')
WHERE jp.title = 'Full-Stack Product Engineer (Early Cohort)'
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
    'Site Reliability Engineer Intern',
    cp.company_name,
    'INTERNSHIP',
    'Bengaluru (Hybrid)',
    '42,000 / month',
    'Automate production container health checks, Kubernetes rollouts, Linux telemetry, and Python runbooks.',
    'PUBLISHED',
    7.00,
    'Computer Science, Information Technology, Electronics, ECE',
    2026,
    TIMESTAMPADD(DAY, -5, CURRENT_DATE),
    TIMESTAMPADD(DAY, -19, CURRENT_TIMESTAMP(6)),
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
    SELECT 1 FROM job_postings jp WHERE jp.title = 'Site Reliability Engineer Intern'
);

INSERT INTO posting_skills (posting_id, skill_id)
SELECT jp.id, s.id
FROM job_postings jp
JOIN skills s ON s.name IN ('Docker', 'Kubernetes', 'Linux', 'CI/CD', 'Python')
WHERE jp.title = 'Site Reliability Engineer Intern'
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
    'Software Test Automation Engineer',
    cp.company_name,
    'JOB',
    'Hyderabad (Onsite)',
    '10.8 LPA',
    'Design resilient API contract suites with JUnit 5, automate regression checks in Git CI, and audit SQL query speed.',
    'PUBLISHED',
    6.50,
    'Computer Science, Information Technology, Electronics, ECE',
    2026,
    TIMESTAMPADD(DAY, -9, CURRENT_DATE),
    TIMESTAMPADD(DAY, -24, CURRENT_TIMESTAMP(6)),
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
    SELECT 1 FROM job_postings jp WHERE jp.title = 'Software Test Automation Engineer'
);

INSERT INTO posting_skills (posting_id, skill_id)
SELECT jp.id, s.id
FROM job_postings jp
JOIN skills s ON s.name IN ('Java', 'JUnit 5', 'Git', 'REST APIs', 'SQL Optimization')
WHERE jp.title = 'Software Test Automation Engineer'
  AND NOT EXISTS (
      SELECT 1 FROM posting_skills ps WHERE ps.posting_id = jp.id AND ps.skill_id = s.id
  );
