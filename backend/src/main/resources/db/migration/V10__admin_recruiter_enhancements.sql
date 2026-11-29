ALTER TABLE company_profiles ADD COLUMN verified BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE applications ADD COLUMN dsa_score INT NULL;
ALTER TABLE applications ADD COLUMN system_design_score INT NULL;
ALTER TABLE applications ADD COLUMN hr_score INT NULL;
ALTER TABLE applications ADD COLUMN evaluation_summary VARCHAR(500) NULL;
