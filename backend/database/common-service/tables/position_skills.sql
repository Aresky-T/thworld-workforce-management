-- Position Skills mapping table (Bảng ánh xạ kỹ năng bắt buộc cho từng chức vụ)
DROP TABLE IF EXISTS position_skills CASCADE;
CREATE TABLE IF NOT EXISTS position_skills
(
    position_id UUID NOT NULL,
    skill_id    UUID NOT NULL,
    mandatory   BOOLEAN,
    CONSTRAINT pk_position_skills PRIMARY KEY (position_id, skill_id),
    CONSTRAINT fk_position_skills_on_position_id
        FOREIGN KEY (position_id) REFERENCES positions (id) ON DELETE CASCADE,
    CONSTRAINT fk_position_skills_on_skill_id
        FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
);

CREATE INDEX idx_position_skills_on_position_id ON position_skills (position_id);
CREATE INDEX idx_position_skills_on_skill_id ON position_skills (skill_id);
