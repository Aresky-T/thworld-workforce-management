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