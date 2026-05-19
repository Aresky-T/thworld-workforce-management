-- Shift preferences table (Nguyện vọng đăng ký ca làm việc của nhân viên)
DROP TABLE IF EXISTS desired_shifts;

CREATE TABLE IF NOT EXISTS desired_shifts (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    branch_id UUID NOT NULL, -- FK → branches (cross-service ref)
    staff_id UUID NOT NULL, -- FK → staffs (cross-service ref)
    shift_id UUID NOT NULL, -- FK → shifts (cross-service ref)
    work_date DATE NOT NULL, -- Ngày cụ thể muốn đăng ký
    -- schedule_week DATE, -- Tuần lập lịch (Monday of the week)
    -- priority INT NOT NULL, -- Mức độ ưu tiên dựa theo kinh nghiệm/kỹ năng (1 = thấp nhất)
    reason TEXT, -- Lý do đăng ký nguyện vọng
    approve_status VARCHAR(50) NOT NULL, -- PENDING, APPROVED, REJECTED
    approved_by VARCHAR(50),
    approved_at TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL,
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT uk_desired_shifts UNIQUE (
        staff_id,
        shift_id,
        work_date
    )
);

CREATE INDEX idx_desired_shifts_branch ON desired_shifts (branch_id);
CREATE INDEX idx_desired_shifts_staff ON desired_shifts (staff_id);
CREATE INDEX idx_desired_shifts_work_date ON desired_shifts (work_date);
