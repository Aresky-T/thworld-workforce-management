-- Schedule assignments table (Bảng phân công cụ thể: NV nào làm ca nào, ngày nào, zone nào)
DROP TABLE IF EXISTS schedule_assignments;
CREATE TABLE schedule_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    schedule_id UUID NOT NULL, -- Tuần lập lịch
    work_date DATE NOT NULL, -- Ngày cụ thể trong tuần
    shift_id UUID, -- FK → shifts
    zone_id UUID, -- FK → zones
    staff_id UUID, -- FK → staffs
    requirement_id UUID, -- FK → schedule_requirements
    -- Thời gian thực tế (có thể override từ shift mặc định)
    actual_start TIME,
    actual_end TIME,

    auto_assigned BOOLEAN DEFAULT TRUE, -- TRUE = thuật toán xếp, FALSE = quản lý xếp tay
    notes TEXT,
    
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255) NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    CONSTRAINT fk_schedule_assignments_on_schedule_id FOREIGN KEY (schedule_id) REFERENCES schedules (id) ON DELETE CASCADE,
    CONSTRAINT fk_schedule_assignments_on_requirement_id FOREIGN KEY (requirement_id) REFERENCES schedule_requirements (id) ON DELETE CASCADE
);

-- Ràng buộc: 1 NV chỉ có 1 assignment cho 1 shift trong 1 ngày
-- ALTER TABLE schedule_assignments ADD
--     CONSTRAINT uk_schedule_assignments UNIQUE (
--         schedule_id,
--         work_date,
--         shift_id,
--         staff_id,
--         zone_id,
--         requirement_id
--     );

CREATE INDEX idx_schedule_assignment_on_schedule ON schedule_assignments (schedule_id);

CREATE INDEX idx_schedule_assignment_on_staff ON schedule_assignments (staff_id);

CREATE INDEX idx_schedule_assignment_on_date ON schedule_assignments (work_date);

CREATE INDEX idx_schedule_assignment_on_zone ON schedule_assignments (zone_id);