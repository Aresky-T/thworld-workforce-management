-- Active: 1774525260748@@127.0.0.1@5432@thworld-scheduling-db@public
-- Schedule Requirements table (Bảng yêu cầu định biên nhân sự tối thiểu cho lập lịch)
DROP TABLE IF EXISTS schedule_requirements;

CREATE TABLE IF NOT EXISTS schedule_requirements (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    code VARCHAR(100) NOT NULL,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50),
    branch_id UUID NOT NULL,
    shift_id UUID,
    zone_id UUID,
    position_id UUID,
    day_type VARCHAR(50),
    specific_date DATE,
    priority INT NOT NULL DEFAULT 1,
    min_staff_count INT NOT NULL,
    active_status VARCHAR(50) NOT NULL,
    effect_date DATE NOT NULL,
    expiry_date DATE,
    description VARCHAR(500),
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL,
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(50),
    PRIMARY KEY (id),

    CONSTRAINT uk_schedule_requirements_branch_code UNIQUE (branch_id, code),

    CONSTRAINT uk_schedule_requirements_specific UNIQUE (
        branch_id,
        zone_id,
        shift_id,
        position_id,
        day_type,
        specific_date
    ),

    CONSTRAINT ck_schedule_requirements_effective_date CHECK (
        expiry_date IS NULL OR expiry_date >= effect_date
    )
);

ALTER TABLE schedule_requirements ADD COLUMN type VARCHAR(50);

CREATE INDEX idx_schedule_requirements_branch ON schedule_requirements (branch_id);
CREATE INDEX idx_schedule_requirements_code ON schedule_requirements (code);
CREATE INDEX idx_schedule_requirements_zone ON schedule_requirements (zone_id);
CREATE INDEX idx_schedule_requirements_shift ON schedule_requirements (shift_id);
CREATE INDEX idx_schedule_requirements_date ON schedule_requirements (specific_date);

UPDATE schedule_requirements SET active_status = 'A' where branch_id  = '8322117d-4fbb-476a-807e-33913fbf8e90';