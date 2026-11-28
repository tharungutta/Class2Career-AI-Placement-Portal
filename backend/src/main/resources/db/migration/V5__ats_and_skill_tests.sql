ALTER TABLE student_profiles
    ADD COLUMN ats_score DECIMAL(5, 2) NULL;

ALTER TABLE student_profiles
    ADD COLUMN ats_grade VARCHAR(10) NULL;

ALTER TABLE student_profiles
    ADD COLUMN ats_report_json TEXT NULL;

ALTER TABLE student_profiles
    ADD COLUMN ats_analyzed_at DATETIME(6) NULL;

ALTER TABLE student_skills
    ADD COLUMN verified BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE student_skills
    ADD COLUMN last_quiz_score INT NULL;

CREATE TABLE IF NOT EXISTS skill_test_attempts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    score INT NOT NULL,
    total_questions INT NOT NULL,
    passed BOOLEAN NOT NULL,
    attempted_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_skill_attempt_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_skill_attempt_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

CREATE INDEX idx_skill_test_student_skill ON skill_test_attempts(student_id, skill_id);
