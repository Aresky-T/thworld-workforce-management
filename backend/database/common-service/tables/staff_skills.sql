-- Staff Skills mapping table (Bảng ánh xạ kỹ năng của nhân viên)
DROP TABLE IF EXISTS staff_skills;
CREATE TABLE IF NOT EXISTS staff_skills (
    id            UUID         NOT NULL DEFAULT gen_random_uuid(),
    staff_id      UUID NOT NULL,
    skill_id      UUID NOT NULL,
    proficiency   VARCHAR(50)  NOT NULL, -- Cấp độ kỹ năng: BASIC, INTERMEDIATE, ADVANCED, EXPERT, v.v.
    PRIMARY KEY (id),
    CONSTRAINT uk_staff_skills_on_staff_id_and_skill_id UNIQUE (staff_id, skill_id),
    CONSTRAINT fk_staff_skills_on_staff_id
        FOREIGN KEY (staff_id) REFERENCES staffs (id) ON DELETE CASCADE,
    CONSTRAINT fk_staff_skills_on_skill_id
        FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
);

CREATE INDEX idx_staff_skills_on_staff_id ON staff_skills (staff_id);
CREATE INDEX idx_staff_skills_on_skill_id ON staff_skills (skill_id);