ALTER TABLE job_postings ADD COLUMN hiring_rounds_json TEXT NULL;
ALTER TABLE applications ADD COLUMN current_round_index INT NOT NULL DEFAULT 0;
