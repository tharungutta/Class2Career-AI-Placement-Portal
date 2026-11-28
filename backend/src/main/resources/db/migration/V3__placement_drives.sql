CREATE TABLE placement_drives (
    id BIGINT NOT NULL AUTO_INCREMENT,
    posting_id BIGINT NOT NULL,
    recruiter_id BIGINT NOT NULL,
    title VARCHAR(180) NOT NULL,
    drive_date DATETIME(6) NOT NULL,
    location_or_mode VARCHAR(200) NOT NULL,
    instructions VARCHAR(1000),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_drives_posting FOREIGN KEY (posting_id) REFERENCES job_postings (id) ON DELETE CASCADE,
    CONSTRAINT fk_drives_recruiter FOREIGN KEY (recruiter_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_drives_date ON placement_drives (drive_date);
CREATE INDEX idx_drives_posting ON placement_drives (posting_id);
CREATE INDEX idx_drives_recruiter ON placement_drives (recruiter_id);
