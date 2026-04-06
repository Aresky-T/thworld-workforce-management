-- Staffing Requirement Skills table (Bảng yêu cầu định biên nhân sự tối thiểu theo skill)

DROP TABLE IF EXISTS staffing_requirement_skills;

CREATE TABLE IF NOT EXISTS staffing_requirement_skills (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    requirement_id UUID NOT NULL, -- FK → staffing_requirements
    skill_id UUID NOT NULL, -- FK → skills (cross-service ref)
    min_staff_count INT NOT NULL, -- Số lượng nhân viên tối thiểu có kỹ năng này
    mandatory BOOLEAN NOT NULL DEFAULT FALSE, -- Bắt buộc phải có kỹ năng này
    PRIMARY KEY (id),
    CONSTRAINT uk_staffing_requirement_skills UNIQUE (requirement_id, skill_id)
);

CREATE INDEX idx_staffing_requirement_skills_requirement ON staffing_requirement_skills (requirement_id);

CREATE INDEX idx_staffing_requirement_skills_skill ON staffing_requirement_skills (skill_id);

ALTER TABLE staffing_requirement_skills
ADD CONSTRAINT fk_staffing_requirement_skills_requirement FOREIGN KEY (requirement_id) REFERENCES staffing_requirements (id) ON DELETE CASCADE