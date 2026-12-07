-- Schedule Requirements table (Bảng yêu cầu định biên nhân sự tối thiểu cho lập lịch)
DROP TABLE IF EXISTS schedule_requirements CASCADE;
CREATE TABLE IF NOT EXISTS schedule_requirements
(
    id              UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code            VARCHAR(100)                NOT NULL,
    name            VARCHAR(100)                NOT NULL,
    branch_id       UUID                        NOT NULL,
    type            VARCHAR(50)                 NOT NULL,
    shift_id        UUID,
    zone_id         UUID,
    position_id     UUID,
    day_type        VARCHAR(50),
    specific_date   DATE,
    priority        INTEGER                     NOT NULL DEFAULT 1,
    min_staff_count INTEGER                     NOT NULL,
    active_status   VARCHAR(50)                 NOT NULL,
    effect_date     DATE                        NOT NULL,
    expiry_date     DATE,
    description     VARCHAR(500),
    created_at      TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(50)                 NOT NULL,
    modified_at     TIMESTAMP WITHOUT TIME ZONE,
    modified_by     VARCHAR(50),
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
        (expiry_date IS NULL) OR (expiry_date >= effect_date)
    )
);

CREATE INDEX idx_schedule_requirements_branch ON schedule_requirements (branch_id);
CREATE INDEX idx_schedule_requirements_code ON schedule_requirements (code);
