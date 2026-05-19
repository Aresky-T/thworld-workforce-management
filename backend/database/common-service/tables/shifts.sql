-- Active: 1774525260748@@127.0.0.1@5432@thworld-common-db@public
-- Shifts table (Danh mục Ca làm việc)
DROP TABLE IF EXISTS shifts;
CREATE TABLE IF NOT EXISTS shifts (
    id            UUID         NOT NULL DEFAULT gen_random_uuid(),
    code          VARCHAR(50)     NOT NULL, -- Mã ca làm việc, VD: SHIFT_01, v.v.
    name          VARCHAR(255)    NOT NULL, -- VD: Ca sáng, Ca chiều, Ca tối, Ca ngày, Ca đêm, Ca gãy, Ca OT, v.v.
    start_time    TIME            NOT NULL, -- Giờ bắt đầu ca
    end_time      TIME            NOT NULL, -- Giờ kết thúc ca
    duration_hours DECIMAL(4,2) NOT NULL, -- Số giờ (tự tính hoặc nhập)
    shift_type    VARCHAR(50)     NOT NULL, -- Loại ca: MORNING, AFTERNOON, NIGHT, FULL_DAY, REGULAR, OVERTIME, SPLIT, v.v.
    break_minutes INTEGER DEFAULT 0, -- Số phút nghỉ giữa ca
    branch_id     UUID NOT NULL,
    color_code    VARCHAR(50)     NOT NULL, -- Màu sắc hiển thị trên UI
    status        VARCHAR(50)     NOT NULL DEFAULT 'A',
    created_at    TIMESTAMP WITHOUT TIME ZONE         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by    VARCHAR(255)        NOT NULL             DEFAULT 'system',
    modified_at   TIMESTAMP WITHOUT TIME ZONE,
    modified_by   VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_shifts_code UNIQUE (code),
    CONSTRAINT fk_shifts_on_branch_id
        FOREIGN KEY (branch_id) REFERENCES branch (id) ON DELETE CASCADE
);

CREATE INDEX idx_shifts_on_branch_id ON shifts (branch_id);

ALTER TABLE shifts
    DROP CONSTRAINT uk_shifts_code,
    ADD CONSTRAINT uk_shifts_code_branch UNIQUE (code, branch_id);