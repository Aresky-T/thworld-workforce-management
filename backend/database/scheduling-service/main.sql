-- Active: 1774525260748@@127.0.0.1@5432@thworld-scheduling-db@public
-- Scheduling Service Database Schema

-- Desired Shifts Table (Nguyện vọng đăng ký ca làm việc của nhân viên)
DROP TABLE IF EXISTS desired_shifts CASCADE;
CREATE TABLE IF NOT EXISTS desired_shifts
(
    id             UUID                        NOT NULL DEFAULT gen_random_uuid(),
    branch_id      UUID                        NOT NULL, -- FK → branch (cross-service ref)
    staff_id       UUID                        NOT NULL, -- FK → staffs (cross-service ref)
    shift_id       UUID                        NOT NULL, -- FK → shifts (cross-service ref)
    work_date      DATE                        NOT NULL, -- Ngày cụ thể muốn đăng ký
    reason         TEXT, -- Lý do đăng ký nguyện vọng
    approve_status VARCHAR(50)                 NOT NULL, -- PENDING, APPROVED, REJECTED
    approved_by    VARCHAR(50),
    approved_at    TIMESTAMP WITHOUT TIME ZONE,
    created_at     TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by     VARCHAR(50)                 NOT NULL,
    modified_at    TIMESTAMP WITHOUT TIME ZONE,
    modified_by    VARCHAR(50),
    PRIMARY KEY (id)
);

CREATE INDEX idx_desired_shifts_branch ON desired_shifts (branch_id);
CREATE INDEX idx_desired_shifts_staff ON desired_shifts (staff_id);
CREATE INDEX idx_desired_shifts_work_date ON desired_shifts (work_date);

CREATE UNIQUE INDEX uk_desired_shifts
    ON desired_shifts (staff_id, shift_id, work_date)
    WHERE approve_status IN ('P', 'N', 'PENDING', 'WAIT_FOR_APPROVE');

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

-- Schedule Skill Requirements table (Bảng yêu cầu định biên nhân sự tối thiểu theo skill)
DROP TABLE IF EXISTS schedule_skill_requirements CASCADE;
CREATE TABLE IF NOT EXISTS schedule_skill_requirements
(
    id             UUID    NOT NULL DEFAULT gen_random_uuid(),
    requirement_id UUID    NOT NULL,
    skill_id       UUID    NOT NULL,
    mandatory      BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    CONSTRAINT uk_schedule_skill_requirements UNIQUE (requirement_id, skill_id),
    CONSTRAINT fk_schedule_skill_requirements_requirement_id
        FOREIGN KEY (requirement_id) REFERENCES schedule_requirements (id) ON DELETE CASCADE
);

CREATE INDEX idx_schedule_skill_requirements_requirement_id
    ON schedule_skill_requirements (requirement_id);
CREATE INDEX idx_schedule_skill_requirements_skill_id
    ON schedule_skill_requirements (skill_id);

-- Schedules table (Bảng lịch làm việc - mỗi bản ghi = 1 tuần lập lịch cho 1 branch)
DROP TABLE IF EXISTS schedules CASCADE;
CREATE TABLE IF NOT EXISTS schedules
(
    id                 UUID                        NOT NULL,
    branch_id          UUID                        NOT NULL, -- FK → branch
    schedule_name      VARCHAR(255)                NOT NULL, -- VD: "Lịch tuần 15/2026 - TH World HN"
    week_start         DATE                        NOT NULL, -- Ngày thứ Hai của tuần
    week_end           DATE                        NOT NULL, -- Ngày Chủ Nhật của tuần
    -- Điểm chất lượng
    hard_score         INTEGER                              DEFAULT 0, -- Điểm ràng buộc cứng (0 = không vi phạm)
    medium_score       INTEGER                              DEFAULT 0, -- Điểm ràng buộc trung bình (0 = không vi phạm)
    soft_score         INTEGER                              DEFAULT 0, -- Điểm ràng buộc mềm (càng cao càng tốt)
    -- Metadata thuật toán
    algorithm_used     VARCHAR(100), -- GENETIC, CONSTRAINT_PROGRAMMING, HEURISTIC
    generation_time_ms BIGINT, -- Thời gian chạy thuật toán (ms)
    notes              TEXT,
    version            INTEGER                     NOT NULL DEFAULT 1, -- Phiên bản (hỗ trợ tạo nhiều bản draft)
    status             VARCHAR(50)                 NOT NULL,
    published_at       TIMESTAMP WITHOUT TIME ZONE,
    published_by       VARCHAR(255),
    created_at         TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by         VARCHAR(255)                NOT NULL,
    modified_at        TIMESTAMP WITHOUT TIME ZONE,
    modified_by        VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_schedule UNIQUE (branch_id, week_start, version)
);

CREATE INDEX idx_schedule_branch ON schedules (branch_id);
CREATE INDEX idx_schedule_week ON schedules (week_start);
CREATE INDEX idx_schedule_publish_status ON schedules (status);

-- Schedule assignments table (Bảng phân công cụ thể: NV nào làm ca nào, ngày nào, zone nào)
DROP TABLE IF EXISTS schedule_assignments CASCADE;
CREATE TABLE IF NOT EXISTS schedule_assignments
(
    id             UUID                        NOT NULL DEFAULT gen_random_uuid(),
    schedule_id    UUID                        NOT NULL, -- Tuần lập lịch
    work_date      DATE                        NOT NULL, -- Ngày cụ thể trong tuần
    shift_id       UUID                        NOT NULL, -- FK → shifts
    zone_id        UUID, -- FK → zones
    staff_id       UUID, -- FK → staffs
    requirement_id UUID, -- FK → schedule_requirements
    -- Thời gian thực tế (có thể override từ shift mặc định)
    actual_start   TIME,
    actual_end     TIME,
    auto_assigned  BOOLEAN                              DEFAULT TRUE, -- TRUE = thuật toán xếp, FALSE = quản lý xếp tay
    notes          TEXT,
    created_at     TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by     VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at    TIMESTAMP WITHOUT TIME ZONE,
    modified_by    VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT fk_schedule_assignments_on_schedule_id
        FOREIGN KEY (schedule_id) REFERENCES schedules (id) ON DELETE CASCADE,
    CONSTRAINT fk_schedule_assignments_on_requirement_id
        FOREIGN KEY (requirement_id) REFERENCES schedule_requirements (id) ON DELETE CASCADE
);

CREATE INDEX idx_schedule_assignment_on_schedule ON schedule_assignments (schedule_id);
CREATE INDEX idx_schedule_assignment_on_staff ON schedule_assignments (staff_id);
CREATE INDEX idx_schedule_assignment_on_date ON schedule_assignments (work_date);
CREATE INDEX idx_schedule_assignment_on_zone ON schedule_assignments (zone_id);
