-- Leave requests table (Bảng yêu cầu nghỉ phép của nhân viên)
DROP TABLE IF EXISTS leave_requests;

CREATE TABLE IF NOT EXISTS leave_requests (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    staff_id UUID NOT NULL, -- FK → staffs (cross-service ref)
    leave_type VARCHAR(50) NOT NULL, -- SHIFT_LEAVE, ANNUAL_LEAVE, SICK_LEAVE, PERSONAL, UNPAID, MATERNITY...
    leave_kind  VARCHAR(20) NOT NULL, -- 'DAILY' | 'SHIFT'
    -- Nghỉ theo ngày (DAILY)
    leave_period DATERANGE, -- Dùng daterange thay cho start_date/end_date
    -- Nghỉ theo ca (SHIFT)
    shift_id UUID, -- FK → shifts (cross-service ref)
    shift_date DATE,
    reason TEXT, -- Lý do nghỉ
    status VARCHAR(50) NOT NULL, -- PENDING, APPROVED, REJECTED
    approved_by VARCHAR(50),
    approved_at TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'admin',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(50),
    PRIMARY KEY (id),

    -- Unique constraints
    CONSTRAINT uk_leave_requests UNIQUE ( staff_id, shift_id, shift_date ),

    -- validation constraints
    CONSTRAINT chk_leave_requests_leave_kind CHECK (leave_kind IN ('DAILY', 'SHIFT')),
    CONSTRAINT chk_leave_request_daily_fields CHECK (
        leave_kind != 'DAILY' OR (leave_period IS NOT NULL)
    ),
    CONSTRAINT chk_leave_request_shift_fields CHECK (
        leave_kind != 'SHIFT' OR (shift_id IS NOT NULL AND shift_date IS NOT NULL)
    )
);

CREATE INDEX idx_leave_requests_staff_id ON leave_requests (staff_id);
CREATE INDEX idx_leave_request_shift_id ON leave_requests (shift_id);