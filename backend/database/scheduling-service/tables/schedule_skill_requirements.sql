-- Schedule Skill Requirements table (Bảng yêu cầu định biên nhân sự tối thiểu theo skill)
DROP TABLE IF EXISTS schedule_skill_requirements CASCADE;
CREATE TABLE IF NOT EXISTS schedule_skill_requirements
(
    id             UUID    NOT NULL DEFAULT gen_random_uuid(),
    requirement_id UUID    NOT NULL,
    skill_id       UUID    NOT NULL,
    mandatory      BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    CONSTRAINT uk_schedule_skill_requirements UNIQUE (requirement_id, skill_id),
    CONSTRAINT fk_schedule_skill_requirements_requirement_id
        FOREIGN KEY (requirement_id) REFERENCES schedule_requirements (id) ON DELETE CASCADE
);

CREATE INDEX idx_schedule_skill_requirements_requirement_id
    ON schedule_skill_requirements (requirement_id);
CREATE INDEX idx_schedule_skill_requirements_skill_id
    ON schedule_skill_requirements (skill_id);
