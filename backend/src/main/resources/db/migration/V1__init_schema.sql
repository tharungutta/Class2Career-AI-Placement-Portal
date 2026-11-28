CREATE TABLE users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(30) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE INDEX idx_users_role ON users (role);

CREATE TABLE student_profiles (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    department VARCHAR(120),
    graduation_year INT,
    cgpa DECIMAL(4,2),
    bio VARCHAR(1000),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_student_profiles_user UNIQUE (user_id),
    CONSTRAINT fk_student_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE company_profiles (
    id BIGINT NOT NULL AUTO_INCREMENT,
    recruiter_id BIGINT NOT NULL,
    company_name VARCHAR(160) NOT NULL,
    industry VARCHAR(120),
    website VARCHAR(300),
    location VARCHAR(150),
    description VARCHAR(1500),
    contact_email VARCHAR(255),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_company_profiles_recruiter UNIQUE (recruiter_id),
    CONSTRAINT fk_company_profiles_recruiter FOREIGN KEY (recruiter_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_company_profiles_name ON company_profiles (company_name);

CREATE TABLE skills (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(80) NOT NULL,
    description VARCHAR(500),
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_skills_name UNIQUE (name)
);

CREATE INDEX idx_skills_category ON skills (category);

CREATE TABLE student_skills (
    id BIGINT NOT NULL AUTO_INCREMENT,
    student_profile_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_student_skills_pair UNIQUE (student_profile_id, skill_id),
    CONSTRAINT fk_student_skills_profile FOREIGN KEY (student_profile_id) REFERENCES student_profiles (id) ON DELETE CASCADE,
    CONSTRAINT fk_student_skills_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
);

CREATE INDEX idx_student_skills_profile ON student_skills (student_profile_id);
CREATE INDEX idx_student_skills_skill ON student_skills (skill_id);

CREATE TABLE job_postings (
    id BIGINT NOT NULL AUTO_INCREMENT,
    recruiter_id BIGINT NOT NULL,
    company_profile_id BIGINT,
    title VARCHAR(180) NOT NULL,
    company_name VARCHAR(160) NOT NULL,
    posting_type VARCHAR(30) NOT NULL,
    location VARCHAR(150) NOT NULL,
    compensation VARCHAR(120),
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL,
    min_cgpa DECIMAL(4,2),
    eligible_departments VARCHAR(500),
    eligible_graduation_year INT,
    published_at DATETIME(6),
    closed_at DATETIME(6),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_job_postings_recruiter FOREIGN KEY (recruiter_id) REFERENCES users (id),
    CONSTRAINT fk_job_postings_company FOREIGN KEY (company_profile_id) REFERENCES company_profiles (id) ON DELETE SET NULL
);

CREATE INDEX idx_job_postings_status ON job_postings (status);
CREATE INDEX idx_job_postings_recruiter ON job_postings (recruiter_id);
CREATE INDEX idx_job_postings_company ON job_postings (company_profile_id);
CREATE INDEX idx_job_postings_type ON job_postings (posting_type);

CREATE TABLE posting_skills (
    id BIGINT NOT NULL AUTO_INCREMENT,
    posting_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_posting_skills_pair UNIQUE (posting_id, skill_id),
    CONSTRAINT fk_posting_skills_posting FOREIGN KEY (posting_id) REFERENCES job_postings (id) ON DELETE CASCADE,
    CONSTRAINT fk_posting_skills_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
);

CREATE INDEX idx_posting_skills_posting ON posting_skills (posting_id);
CREATE INDEX idx_posting_skills_skill ON posting_skills (skill_id);

CREATE TABLE applications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    posting_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL,
    cover_note VARCHAR(1000),
    applied_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_applications_student_posting UNIQUE (student_id, posting_id),
    CONSTRAINT fk_applications_posting FOREIGN KEY (posting_id) REFERENCES job_postings (id) ON DELETE CASCADE,
    CONSTRAINT fk_applications_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_applications_posting ON applications (posting_id);
CREATE INDEX idx_applications_student ON applications (student_id);
CREATE INDEX idx_applications_status ON applications (status);

CREATE TABLE application_status_history (
    id BIGINT NOT NULL AUTO_INCREMENT,
    application_id BIGINT NOT NULL,
    from_status VARCHAR(30),
    to_status VARCHAR(30) NOT NULL,
    changed_by_user_id BIGINT NOT NULL,
    note VARCHAR(500),
    changed_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_app_history_application FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE,
    CONSTRAINT fk_app_history_actor FOREIGN KEY (changed_by_user_id) REFERENCES users (id)
);

CREATE INDEX idx_app_history_application ON application_status_history (application_id);
CREATE INDEX idx_app_history_changed_at ON application_status_history (changed_at);

CREATE TABLE learning_resources (
    id BIGINT NOT NULL AUTO_INCREMENT,
    skill_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    provider VARCHAR(120) NOT NULL,
    resource_url VARCHAR(500) NOT NULL,
    resource_type VARCHAR(40) NOT NULL,
    practice_task VARCHAR(600) NOT NULL,
    estimated_minutes INT NOT NULL,
    display_order INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_learning_resources_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
);

CREATE INDEX idx_learning_resources_skill ON learning_resources (skill_id);

CREATE TABLE learning_goal_progress (
    id BIGINT NOT NULL AUTO_INCREMENT,
    student_id BIGINT NOT NULL,
    posting_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    learning_resource_id BIGINT NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at DATETIME(6),
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_learning_progress_key UNIQUE (student_id, posting_id, skill_id, learning_resource_id),
    CONSTRAINT fk_learning_progress_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_learning_progress_posting FOREIGN KEY (posting_id) REFERENCES job_postings (id) ON DELETE CASCADE,
    CONSTRAINT fk_learning_progress_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
    CONSTRAINT fk_learning_progress_resource FOREIGN KEY (learning_resource_id) REFERENCES learning_resources (id) ON DELETE CASCADE
);

CREATE INDEX idx_learning_progress_student_posting ON learning_goal_progress (student_id, posting_id);
