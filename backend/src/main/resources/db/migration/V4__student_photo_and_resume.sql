ALTER TABLE student_profiles ADD COLUMN photo_filename VARCHAR(255) NULL;
ALTER TABLE student_profiles ADD COLUMN photo_content_type VARCHAR(100) NULL;
ALTER TABLE student_profiles ADD COLUMN photo_data LONGBLOB NULL;
ALTER TABLE student_profiles ADD COLUMN resume_filename VARCHAR(255) NULL;
ALTER TABLE student_profiles ADD COLUMN resume_content_type VARCHAR(100) NULL;
ALTER TABLE student_profiles ADD COLUMN resume_data LONGBLOB NULL;
ALTER TABLE student_profiles ADD COLUMN resume_updated_at DATETIME(6) NULL;
