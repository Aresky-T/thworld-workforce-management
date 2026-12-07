-- Shift swap request table (Yêu cầu đổi ca giữa các nhân viên)
DROP TABLE IF EXISTS shift_swap_requests CASCADE;
CREATE TABLE IF NOT EXISTS shift_swap_requests
(
    id                      UUID                        NOT NULL DEFAULT gen_random_uuid(),
    branch_id               UUID                        NOT NULL,
    requester_id            UUID                        NOT NULL, -- FK → staffs (NV yêu cầu đổi)
    target_id               UUID, -- FK → staffs (NV nhận yêu cầu)
    requester_assignment_id UUID                        NOT NULL, -- FK → schedule_assignments (ca của NV yêu cầu đổi)
    target_assignment_id    UUID, -- FK → schedule_assignments (ca của NV được yêu cầu đổi)
    desired_shift_id        UUID,
    desired_work_date       DATE,
    swap_type               VARCHAR(20)                 NOT NULL, -- SWAP: đổi ca, GIVE: nhường ca
    reason                  TEXT, -- Lý do đổi ca
    status                  VARCHAR(20)                 NOT NULL,
    approved_by             VARCHAR(255),
    approved_at             TIMESTAMP WITHOUT TIME ZONE, -- Thời gian duyệt
    accepted_at             TIMESTAMP WITHOUT TIME ZONE, -- Thời gian NV target chấp nhận
    expires_at              TIMESTAMP WITHOUT TIME ZONE, -- Thời gian hết hạn yêu cầu
    version                 INTEGER                     NOT NULL DEFAULT 0,
    created_at              TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              VARCHAR(255)                NOT NULL,
    modified_at             TIMESTAMP WITHOUT TIME ZONE,
    modified_by             VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT chk_different_staff CHECK (requester_id <> target_id),
    CONSTRAINT chk_different_assign CHECK (
        (target_assignment_id IS NULL) OR (requester_assignment_id <> target_assignment_id)
    )
);

CREATE INDEX idx_swap_req_branch ON shift_swap_requests (branch_id);
CREATE INDEX idx_swap_req_requester ON shift_swap_requests (requester_id);
CREATE INDEX idx_swap_req_target ON shift_swap_requests (target_id);
