-- Leave requests table (Bảng yêu cầu nghỉ phép của nhân viên)
DROP TABLE IF EXISTS leave_requests CASCADE;
CREATE TABLE IF NOT EXISTS leave_requests
(
    id             UUID                        NOT NULL DEFAULT gen_random_uuid(),
    branch_id      UUID                        NOT NULL, -- FK → branch (cross-service ref)
    staff_id       UUID                        NOT NULL, -- FK → staffs (cross-service ref)
    leave_type     VARCHAR(50)                 NOT NULL, -- SHIFT_LEAVE, ANNUAL_LEAVE, SICK_LEAVE, PERSONAL, UNPAID, MATERNITY...
    leave_kind     VARCHAR(20)                 NOT NULL, -- 'DAILY' | 'SHIFT'
    -- Nghỉ theo ngày (DAILY)
    start_date     DATE,
    end_date       DATE,
    -- Nghỉ theo ca (SHIFT)
    shift_id       UUID, -- FK → shifts (cross-service ref)
    shift_date     DATE,
    reason         TEXT, -- Lý do nghỉ
    approve_status VARCHAR(50)                 NOT NULL, -- PENDING, APPROVED, REJECTED
    approved_by    VARCHAR(50),
    approved_at    TIMESTAMP WITHOUT TIME ZONE,
    created_at     TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by     VARCHAR(50)                 NOT NULL,
    modified_at    TIMESTAMP WITHOUT TIME ZONE,
    modified_by    VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT ck_leave_requests_dates CHECK (
        ((start_date IS NULL) AND (end_date IS NULL))
            OR ((start_date IS NOT NULL) AND (end_date IS NOT NULL) AND (start_date <= end_date))
    )
);

CREATE INDEX idx_leave_request_shift_id ON leave_requests (shift_id);
CREATE INDEX idx_leave_requests_branch_id ON leave_requests (branch_id);
CREATE INDEX idx_leave_requests_staff_id ON leave_requests (staff_id);

-- Partial unique index cho nghỉ theo ca
CREATE UNIQUE INDEX uk_leave_requests_shift
    ON leave_requests (staff_id, shift_id, shift_date)
    WHERE approve_status IN ('P', 'N', 'PENDING', 'WAIT_FOR_APPROVE');

-- Partial unique index cho nghỉ theo khoảng thời gian
CREATE UNIQUE INDEX uk_leave_requests_daily
    ON leave_requests (staff_id, start_date, end_date)
    WHERE approve_status IN ('P', 'N', 'PENDING', 'WAIT_FOR_APPROVE');
