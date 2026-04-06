-- Active: 1774525260748@@127.0.0.1@5432@thworld-scheduling-db@public
-- Scheduling Service Database Schema

-- Staffing Requirements table (Bảng yêu cầu định biên nhân sự tối thiểu cho zone theo ca)
DROP TABLE IF EXISTS staffing_requirements;

CREATE TABLE IF NOT EXISTS staffing_requirements (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    zone_id UUID NOT NULL, -- FK → zones (cross-service ref)
    shift_id UUID NOT NULL, -- FK → shifts (cross-service ref)
    day_type VARCHAR(50) NOT NULL, -- WEEKDAY, WEEKEND, HOLIDAY
    min_staff_count INT NOT NULL, -- Số nhân sự tối thiểu
    priority INT NOT NULL, -- Mức ưu tiên zone (1 = cao nhất)
    effect_date DATE NOT NULL,
    expiry_date DATE, -- NULL = vô thời hạn
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'admin',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT uk_staffing_req UNIQUE (
        zone_id,
        shift_id,
        day_type,
        effect_date
    )
);

CREATE INDEX idx_staffing_req_zone ON staffing_requirements (zone_id);

CREATE INDEX idx_staffing_req_shift ON staffing_requirements (shift_id);

-- Staffing Requirement Skills table (Bảng yêu cầu định biên nhân sự tối thiểu theo skill)
DROP TABLE IF EXISTS staffing_requirement_skills;

CREATE TABLE IF NOT EXISTS staffing_requirement_skills (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    requirement_id UUID NOT NULL, -- FK → staffing_requirements
    skill_id UUID NOT NULL, -- FK → skills (cross-service ref)
    min_staff_count INT NOT NULL, -- Số lượng nhân viên tối thiểu có kỹ năng này
    mandatory BOOLEAN NOT NULL DEFAULT FALSE, -- Bắt buộc phải có kỹ năng này
    PRIMARY KEY (id),
    CONSTRAINT uk_staffing_requirement_skills UNIQUE (requirement_id, skill_id)
);

CREATE INDEX idx_staffing_requirement_skills_requirement ON staffing_requirement_skills (requirement_id);

CREATE INDEX idx_staffing_requirement_skills_skill ON staffing_requirement_skills (skill_id);

ALTER TABLE staffing_requirement_skills
ADD CONSTRAINT fk_staffing_requirement_skills_requirement FOREIGN KEY (requirement_id) REFERENCES staffing_requirements (id) ON DELETE CASCADE;

-- Staffing Forecast table (Bảng dự báo lưu lượng khách hàng)
DROP TABLE IF EXISTS traffic_forecasts;

CREATE TABLE IF NOT EXISTS traffic_forecasts (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    branch_id UUID NOT NULL, -- FK → branches (cross-service ref)
    forecast_date DATE NOT NULL,
    day_type VARCHAR(50) NOT NULL, -- WEEKDAY, WEEKEND, HOLIDAY
    expected_visitors INT NOT NULL, -- Số khách dự kiến
    traffic_level VARCHAR(50) NOT NULL, -- LOW, MEDIUM, HIGH, PEAK
    staffing_multiplier DECIMAL(5, 2) NOT NULL DEFAULT 1.0, -- Hệ số nhân định biên (VD: 1.5 = +50%)
    source VARCHAR(50) NOT NULL, -- MANUAL, HISTORICAL_DATA, TICKETING_SYSTEM
    notes TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'admin',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT uk_traffic_forecasts UNIQUE (branch_id, forecast_date)
);

CREATE INDEX idx_staffing_forecasts_branch ON traffic_forecasts (branch_id);

CREATE INDEX idx_staffing_forecasts_date ON traffic_forecasts (forecast_date);

-- Shift preferences table (Nguyện vọng đăng ký ca làm việc của nhân viên)
DROP TABLE IF EXISTS shift_preferences;

CREATE TABLE IF NOT EXISTS shift_preferences (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    staff_id UUID NOT NULL, -- FK → staffs (cross-service ref)
    shift_id UUID NOT NULL, -- FK → shifts (cross-service ref)
    preference_date DATE NOT NULL, -- Ngày cụ thể muốn đăng ký
    schedule_week DATE, -- Tuần lập lịch (Monday of the week)
    priority INT NOT NULL, -- Mức độ ưu tiên dựa theo kinh nghiệm/kỹ năng (1 = thấp nhất)
    reason TEXT, -- Lý do đăng ký nguyện vọng
    status VARCHAR(50) NOT NULL, -- PENDING, APPROVED, REJECTED
    approved_by VARCHAR(50),
    approved_at TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL DEFAULT 'admin',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT uk_shift_preferences UNIQUE (
        staff_id,
        shift_id,
        preference_date
    )
);

CREATE INDEX idx_shift_preferences_staff ON shift_preferences (staff_id);

CREATE INDEX idx_shift_pref_week ON shift_preferences (schedule_week);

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

    CONSTRAINT uk_leave_requests UNIQUE (
        staff_id,
        shift_id,
        shift_date
    ),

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

-- Schedules table (Bảng lịch làm việc - mỗi bản ghi = 1 tuần lập lịch cho 1 branch)
CREATE TABLE schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    branch_id UUID NOT NULL, -- FK → branch
    schedule_name VARCHAR(255) NOT NULL, -- VD: "Lịch tuần 15/2026 - TH World HN"
    week_start DATE NOT NULL, -- Ngày thứ Hai của tuần
    week_end DATE NOT NULL, -- Ngày Chủ Nhật của tuần
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    -- DRAFT: Bản nháp (đang tạo/chỉnh sửa)
    -- REVIEW: Đang chờ kiểm tra
    -- PUBLISHED: Đã công bố (nhân viên nhìn thấy)
    -- ARCHIVED: Đã lưu trữ
    version INTEGER NOT NULL DEFAULT 1, -- Phiên bản (hỗ trợ tạo nhiều bản draft)
    -- Điểm chất lượng
    hard_score INTEGER DEFAULT 0, -- Điểm ràng buộc cứng (0 = không vi phạm)
    soft_score INTEGER DEFAULT 0, -- Điểm ràng buộc mềm (càng cao càng tốt)
    total_score INTEGER DEFAULT 0, -- Tổng điểm
    -- Metadata thuật toán
    algorithm_used VARCHAR(100), -- GENETIC, CONSTRAINT_PROGRAMMING, HEURISTIC
    generation_time_ms BIGINT, -- Thời gian chạy thuật toán (ms)
    --
    published_at TIMESTAMP WITHOUT TIME ZONE,
    published_by VARCHAR(255),
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255) NOT NULL,
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    CONSTRAINT uk_schedule UNIQUE (
        branch_id,
        week_start,
        version
    )
);

CREATE INDEX idx_schedule_branch ON schedules (branch_id);

CREATE INDEX idx_schedule_week ON schedules (week_start);

CREATE INDEX idx_schedule_status ON schedules (status);

-- Schedule assignments table (Bảng phân công cụ thể: NV nào làm ca nào, ngày nào, zone nào)
CREATE TABLE schedule_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    schedule_id UUID NOT NULL REFERENCES schedules (id) ON DELETE CASCADE, -- Tuần lập lịch
    work_date DATE NOT NULL, -- Ngày cụ thể trong tuần
    staff_id UUID NOT NULL, -- FK → staffs
    shift_id UUID NOT NULL, -- FK → shifts
    zone_id UUID NOT NULL, -- FK → zones
    -- Thời gian thực tế (có thể override từ shift mặc định)
    actual_start TIME,
    actual_end TIME,
    is_auto_assigned BOOLEAN DEFAULT TRUE, -- TRUE = thuật toán xếp, FALSE = quản lý xếp tay
    notes TEXT,
    status VARCHAR(20) NOT NULL, -- DRAFT, PUBLISHED
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255) NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    -- Ràng buộc: 1 NV chỉ có 1 assignment cho 1 shift trong 1 ngày
    CONSTRAINT uk_assignment UNIQUE (
        schedule_id,
        staff_id,
        shift_id,
        work_date
    )
);

CREATE INDEX idx_assign_schedule ON schedule_assignments (schedule_id);

CREATE INDEX idx_assign_staff ON schedule_assignments (staff_id);

CREATE INDEX idx_assign_date ON schedule_assignments (work_date);

CREATE INDEX idx_assign_zone ON schedule_assignments (zone_id);

-- Shift swap request table (Yêu cầu đổi ca giữa các nhân viên)
DROP TABLE IF EXISTS shift_swap_requests;

CREATE TABLE shift_swap_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    requester_id UUID NOT NULL, -- FK → staffs (NV yêu cầu đổi)
    target_id UUID NOT NULL, -- FK → staffs (NV được yêu cầu đổi)
    requester_assignment_id UUID NOT NULL, -- FK → schedule_assignments (ca của NV yêu cầu đổi)
    target_assignment_id UUID, -- FK → schedule_assignments (ca của NV được yêu cầu đổi)
    swap_type VARCHAR(20) NOT NULL, -- SWAP: đổi ca, GIVE: nhường ca
    reason TEXT, -- Lý do đổi ca
    target_status VARCHAR(20) NOT NULL, -- PENDING, ACCEPTED, REJECTED (NV target duyệt)
    manager_status VARCHAR(20) NOT NULL, -- PENDING, APPROVED, REJECTED (Quản lý duyệt)
    approved_by VARCHAR(255),
    approved_at TIMESTAMP WITHOUT TIME ZONE, -- Thời gian duyệt
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255) NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    CONSTRAINT chk_swap_type CHECK (swap_type IN ('SWAP', 'GIVE')),
    CONSTRAINT chk_different_staff CHECK (requester_id != target_id),
    CONSTRAINT chk_different_assign CHECK (
        target_assignment_id IS NULL
        OR requester_assignment_id != target_assignment_id
    ),
    CONSTRAINT chk_swap_assignment CHECK (
        (
            swap_type = 'GIVE'
            AND target_assignment_id IS NULL
        )
        OR (
            swap_type = 'SWAP'
            AND target_assignment_id IS NOT NULL
        )
    )
);

CREATE INDEX idx_swap_req_requester ON shift_swap_requests (requester_id);

CREATE INDEX idx_swap_req_target ON shift_swap_requests (target_id);

-- Mỗi ca chỉ có 1 request PENDING tại 1 thời điểm
CREATE UNIQUE INDEX idx_unique_pending_swap ON shift_swap_requests (requester_assignment_id)
WHERE (
        target_status = 'PENDING'
        OR manager_status = 'PENDING'
    );