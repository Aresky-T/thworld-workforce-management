-- Active: 1779338102750@@127.0.0.1@5432@thworld-scheduling-db@public
-- Shift swap request table (Yêu cầu đổi ca giữa các nhân viên)
DROP TABLE IF EXISTS shift_swap_requests;

CREATE TABLE shift_swap_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    branch_id UUID NOT NULL,
    requester_id UUID NOT NULL, -- FK → staffs (NV yêu cầu đổi)
    target_id UUID, -- FK → staffs (NV nhận yêu cầu)
    requester_assignment_id UUID NOT NULL, -- FK → schedule_assignments (ca của NV yêu cầu đổi)
    target_assignment_id UUID, -- FK → schedule_assignments (ca của NV được yêu cầu đổi)
    desired_shift_id UUID,
    desired_work_date DATE,
    swap_type VARCHAR(20) NOT NULL, -- SWAP: đổi ca, GIVE: nhường ca
    reason TEXT, -- Lý do đổi ca
    status VARCHAR(20) NOT NULL,
    target_approved_status VARCHAR(20) NOT NULL, -- PENDING, ACCEPTED, REJECTED (NV target duyệt)
    manager_approved_status VARCHAR(20) NOT NULL, -- PENDING, APPROVED, REJECTED (Quản lý duyệt)
    approved_by VARCHAR(255),
    approved_at TIMESTAMP WITHOUT TIME ZONE, -- Thời gian duyệt
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255) NOT NULL,
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    responded_at TIMESTAMP WITHOUT TIME ZONE, -- Thời gian NV target phản hồi
    expires_at TIMESTAMP WITHOUT TIME ZONE, -- Thời gian hết hạn yêu cầu
    CONSTRAINT chk_different_staff CHECK (requester_id != target_id),
    CONSTRAINT chk_different_assign CHECK (
        target_assignment_id IS NULL
        OR requester_assignment_id != target_assignment_id
    )
);

-- ALTER TABLE shift_preferences
-- ADD CONSTRAINT chk_swap_type CHECK (swap_type IN ('SWAP', 'GIVE')),
-- ADD CONSTRAINT chk_swap_assignment CHECK (
--     (
--         swap_type = 'GIVE'
--         AND target_assignment_id IS NULL
--     )
--     OR (
--         swap_type = 'SWAP'
--         AND target_assignment_id IS NOT NULL
--     )
-- );

CREATE INDEX idx_swap_req_branch ON shift_swap_requests (branch_id);

CREATE INDEX idx_swap_req_requester ON shift_swap_requests (requester_id);

CREATE INDEX idx_swap_req_target ON shift_swap_requests (target_id);

-- Mỗi ca chỉ có 1 request PENDING tại 1 thời điểm
-- CREATE UNIQUE INDEX idx_unique_pending_swap ON shift_swap_requests (requester_assignment_id)
-- WHERE (
--         target_status = 'PENDING'
--         OR manager_status = 'PENDING'
--     );