CREATE TABLE notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    recipient_id BIGINT NOT NULL,
    type VARCHAR(40) NOT NULL,
    title VARCHAR(180) NOT NULL,
    message VARCHAR(500) NOT NULL,
    link_url VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_notifications_recipient_created ON notifications (recipient_id, is_read, created_at);

CREATE TABLE skill_quiz_sessions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    session_token VARCHAR(64) NOT NULL,
    student_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    question_keys_json TEXT NOT NULL,
    submitted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_skill_quiz_session_token UNIQUE (session_token),
    CONSTRAINT fk_quiz_session_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_quiz_session_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
);

CREATE INDEX idx_quiz_session_lookup ON skill_quiz_sessions (student_id, skill_id, created_at);

ALTER TABLE skill_test_attempts ADD COLUMN served_question_keys TEXT NULL;
ALTER TABLE skill_test_attempts ADD COLUMN missed_topics_json TEXT NULL;
ALTER TABLE skill_test_attempts ADD COLUMN cooldown_until DATETIME(6) NULL;
