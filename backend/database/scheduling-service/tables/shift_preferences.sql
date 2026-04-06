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