-- Active: 1779338102750@@127.0.0.1@5432@thworld-common-db@public
-- ============================================================
-- 1. NOTIFICATION TEMPLATES
-- Lưu mẫu thông báo theo từng loại sự kiện
-- ============================================================
DROP TABLE IF EXISTS notification_templates;

CREATE TABLE notification_templates (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    code VARCHAR(100) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    -- Template hỗ trợ placeholder: {{manager_name}}, {{week_range}}, {{shift_date}}...
    title_template VARCHAR(255) NOT NULL,
    body_template TEXT NOT NULL,
    entity_type VARCHAR(20) NOT NULL,
    -- SCHEDULE, SHIFT, LEAVE_REQUEST, SWAP_REQUEST, SHIFT_TRANSFER, ACCOUNT
    action_url_template VARCHAR(500),
    -- VD: /schedules/{{schedule_id}}
    -- Channels mặc định template này hỗ trợ
    supports_in_app BOOLEAN NOT NULL DEFAULT TRUE,
    supports_email BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255) NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    CONSTRAINT uk_notification_templates_code UNIQUE (code),
    PRIMARY KEY (id)
);
-- ============================================================
-- 2. NOTIFICATION TEMPLATE KEYWORDS
-- Danh sách placeholder hợp lệ của từng template
-- ============================================================
DROP TABLE IF EXISTS notification_template_keywords;
CREATE TABLE notification_template_keywords (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    template_id UUID NOT NULL,
    keyword VARCHAR(50) NOT NULL,
    description VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT fk_template_keywords_template FOREIGN KEY (template_id) REFERENCES notification_templates (id) ON DELETE CASCADE
);

CREATE INDEX idx_template_keywords_template_id ON notification_template_keywords (template_id);
-- ============================================================
-- 3. NOTIFICATIONS
-- Mỗi row = 1 thông báo gửi đến 1 user cụ thể
-- ============================================================
DROP TABLE IF EXISTS notifications;
CREATE TABLE notifications (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    receiver_id UUID NOT NULL,
    -- Người nhận
    -- Nguồn gốc thông báo
    template_id UUID NOT NULL,
    entity_id UUID,
    -- Nội dung đã được render sẵn từ template + data thực tế
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    action_url TEXT,
    -- Relative path: /schedules/uuid-123
    -- Người gửi
    sender_id UUID,
    -- NULL = system
    sender_type VARCHAR(50),
    -- SYSTEM, ADMIN, SERVICE, USER
    -- Grouping: gộp nhiều noti cùng loại/entity thành 1 cụm
    -- Convention: {entity_type}:{entity_id}:{action}
    -- VD: SWAP_REQUEST:uuid-456:PENDING — tất cả request swap cho ca uuid-456
    group_key VARCHAR(50),
    -- Nhóm thông báo (gộp nhiều noti cùng loại)
    -- Trạng thái
    seen_at TIMESTAMP,
    read_at TIMESTAMP,
    expires_at TIMESTAMP,
    -- Priority: ảnh hưởng thứ tự hiển thị và có gửi email không
    priority SMALLINT NOT NULL DEFAULT 0,
    -- Trạng thái tổng
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_notifications_template FOREIGN KEY (template_id) REFERENCES notification_templates (id) ON DELETE RESTRICT
);

CREATE INDEX idx_notifications_receiver_id ON notifications (receiver_id);

CREATE INDEX idx_notifications_user_unseen ON notifications (receiver_id, created_at DESC)
WHERE
    seen_at IS NULL;

CREATE INDEX idx_notifications_user_unread ON notifications (receiver_id, created_at DESC)
WHERE
    read_at IS NULL;
-- Group key index — dùng khi gộp noti cùng cụm
CREATE INDEX idx_notifications_group_key ON notifications (receiver_id, group_key)
WHERE
    group_key IS NOT NULL;

-- ============================================================
-- 4. NOTIFICATION DELIVERIES
-- Track trạng thái gửi thực tế qua từng kênh (IN_APP, EMAIL)
-- ============================================================
DROP TABLE IF EXISTS notification_deliveries;

CREATE TABLE notification_deliveries (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    notification_id UUID NOT NULL,
    channel VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    -- SKIPPED: user tắt channel này trong preferences
    sent_at TIMESTAMP,
    failed_at TIMESTAMP,
    retry_count SMALLINT NOT NULL DEFAULT 0,
    error_message TEXT,
    PRIMARY KEY (id),
    CONSTRAINT fk_deliveries_notification FOREIGN KEY (notification_id) REFERENCES notifications (id) ON DELETE CASCADE
);

CREATE INDEX idx_deliveries_notification_id ON notification_deliveries (notification_id);

-- ============================================================
-- 5. NOTIFICATION PREFERENCES
-- User tự bật/tắt từng loại thông báo theo từng kênh
-- ============================================================
DROP TABLE IF EXISTS notification_preferences;
CREATE TABLE notification_preferences (
    user_id UUID NOT NULL,
    template_id UUID NOT NULL,
    channel VARCHAR(20) NOT NULL,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, template_id, channel),
    CONSTRAINT fk_preferences_template FOREIGN KEY (template_id) REFERENCES notification_templates (id) ON DELETE CASCADE
);

-- ============================================================
-- 6. NOTIFICATION TEMPLATES SEED DATA
-- ============================================================
INSERT INTO notification_templates (id, code, name, description, title_template, body_template, entity_type, action_url_template, supports_in_app, supports_email) VALUES
-- 1. LEAVE_REQUEST_SENT
(gen_random_uuid(), 'LEAVE_REQUEST_SENT', 'Yêu cầu nghỉ phép mới', 'Gửi cho quản lý khi nhân viên gửi đơn nghỉ phép', 'Yêu cầu nghỉ phép mới từ {{employeeName}}', 'Nhân viên {{employeeName}} đã tạo yêu cầu nghỉ phép ({{leaveType}}) cho khoảng thời gian {{leavePeriod}} với lý do: {{reason}}.', 'LEAVE_REQUEST', '/schedules/leaves/{{leaveRequestId}}', TRUE, FALSE),

-- 2. LEAVE_REQUEST_APPROVED
(gen_random_uuid(), 'LEAVE_REQUEST_APPROVED', 'Yêu cầu nghỉ phép được duyệt', 'Gửi cho nhân viên khi đơn nghỉ phép được duyệt', 'Yêu cầu nghỉ phép của bạn đã được duyệt', 'Quản lý {{managerName}} đã duyệt yêu cầu nghỉ phép ({{leaveType}}) của bạn trong thời gian {{leavePeriod}}.', 'LEAVE_REQUEST', '/schedules/leaves/{{leaveRequestId}}', TRUE, FALSE),

-- 3. LEAVE_REQUEST_REJECTED
(gen_random_uuid(), 'LEAVE_REQUEST_REJECTED', 'Yêu cầu nghỉ phép bị từ chối', 'Gửi cho nhân viên khi đơn nghỉ phép bị từ chối', 'Yêu cầu nghỉ phép của bạn đã bị từ chối', 'Quản lý {{managerName}} đã từ chối yêu cầu nghỉ phép ({{leaveType}}) của bạn trong thời gian {{leavePeriod}}. Lý do: {{rejectionReason}}', 'LEAVE_REQUEST', '/schedules/leaves/{{leaveRequestId}}', TRUE, FALSE),

-- 4. DESIRED_SHIFT_REQUEST_SENT
(gen_random_uuid(), 'DESIRED_SHIFT_REQUEST_SENT', 'Yêu cầu ca làm việc mong muốn mới', 'Gửi cho quản lý khi nhân viên gửi nguyện vọng ca làm việc', 'Yêu cầu ca làm việc mong muốn mới từ {{employeeName}}', 'Nhân viên {{employeeName}} mong muốn đăng ký ca {{shiftName}} ngày {{preferenceDate}}.', 'SHIFT', '/schedules/desired-shifts/{{desiredShiftId}}', TRUE, FALSE),

-- 5. DESIRED_SHIFT_REQUEST_APPROVED
(gen_random_uuid(), 'DESIRED_SHIFT_REQUEST_APPROVED', 'Ca mong muốn được duyệt', 'Gửi cho nhân viên khi ca mong muốn được duyệt', 'Nguyện vọng ca làm việc của bạn đã được duyệt', 'Quản lý {{managerName}} đã duyệt nguyện vọng làm ca {{shiftName}} ngày {{preferenceDate}} của bạn.', 'SHIFT', '/schedules/desired-shifts/{{desiredShiftId}}', TRUE, FALSE),

-- 6. DESIRED_SHIFT_REQUEST_REJECTED
(gen_random_uuid(), 'DESIRED_SHIFT_REQUEST_REJECTED', 'Ca mong muốn bị từ chối', 'Gửi cho nhân viên khi ca mong muốn bị từ chối', 'Nguyện vọng ca làm việc của bạn bị từ chối', 'Quản lý {{managerName}} đã từ chối nguyện vọng làm ca {{shiftName}} ngày {{preferenceDate}} của bạn. Lý do: {{rejectionReason}}', 'SHIFT', '/schedules/desired-shifts/{{desiredShiftId}}', TRUE, FALSE),

-- 7. SHIFT_SWAP_SENT
(gen_random_uuid(), 'SHIFT_SWAP_SENT', 'Yêu cầu đổi/nhường ca mới', 'Gửi cho đồng nghiệp trong chi nhánh khi có yêu cầu đổi ca', 'Yêu cầu đổi/nhường ca từ {{employeeName}}', 'Đồng nghiệp {{employeeName}} đang cần {{swapTypeDescription}} ca {{shiftName}} vào ngày {{workDate}}. Vui lòng kiểm tra nếu bạn có thể nhận ca.', 'SHIFT_SWAP_REQUEST', '/schedules/swaps/{{shiftSwapRequestId}}', TRUE, FALSE),

-- 8. SHIFT_SWAP_ACCEPTED
(gen_random_uuid(), 'SHIFT_SWAP_ACCEPTED', 'Yêu cầu đổi ca được chấp nhận', 'Gửi cho nhân viên tạo yêu cầu khi đồng nghiệp đồng ý nhận', 'Yêu cầu đổi ca của bạn đã được chấp nhận', 'Đồng nghiệp {{acceptorName}} đã chấp nhận yêu cầu {{swapTypeDescription}} ca {{shiftName}} ngày {{workDate}} của bạn. Đang chờ quản lý phê duyệt.', 'SHIFT_SWAP_REQUEST', '/schedules/swaps/{{shiftSwapRequestId}}', TRUE, FALSE),

-- 9. SHIFT_SWAP_APPROVED
(gen_random_uuid(), 'SHIFT_SWAP_APPROVED', 'Yêu cầu đổi ca được phê duyệt', 'Gửi cho hai nhân viên liên quan khi quản lý duyệt đổi ca', 'Yêu cầu đổi ca đã được phê duyệt', 'Quản lý {{managerName}} đã duyệt yêu cầu đổi ca {{shiftName}} ngày {{workDate}}.', 'SHIFT_SWAP_REQUEST', '/schedules/swaps/{{shiftSwapRequestId}}', TRUE, FALSE),

-- 10. SHIFT_SWAP_REJECTED
(gen_random_uuid(), 'SHIFT_SWAP_REJECTED', 'Yêu cầu đổi ca bị từ chối', 'Gửi cho hai nhân viên liên quan khi quản lý từ chối đổi ca', 'Yêu cầu đổi ca bị từ chối', 'Quản lý {{managerName}} đã từ chối yêu cầu đổi ca {{shiftName}} ngày {{workDate}}. Lý do: {{rejectionReason}}', 'SHIFT_SWAP_REQUEST', '/schedules/swaps/{{shiftSwapRequestId}}', TRUE, FALSE),

-- 11. NEW_SCHEDULE_PUBLISHED
(gen_random_uuid(), 'NEW_SCHEDULE_PUBLISHED', 'Lịch làm việc mới được công bố', 'Gửi cho nhân viên chi nhánh khi lịch tuần mới được công bố', 'Lịch làm việc mới tuần {{weekRange}} đã được công bố', 'Quản lý {{managerName}} đã công bố lịch làm việc mới cho tuần từ {{weekStart}} đến {{weekEnd}} (Lịch: {{scheduleName}}).', 'SCHEDULE', '/schedules/{{scheduleId}}', TRUE, FALSE),

-- 12. STAFF_SCHEDULE_UPDATED
(gen_random_uuid(), 'STAFF_SCHEDULE_UPDATED', 'Lịch làm việc của bạn được cập nhật', 'Gửi cho nhân viên khi lịch làm việc của họ thay đổi', 'Lịch làm việc của bạn đã được cập nhật', 'Quản lý {{managerName}} đã cập nhật lịch làm việc của bạn cho tuần từ {{weekStart}} đến {{weekEnd}} (Lịch: {{scheduleName}}).', 'SCHEDULE', '/schedules/my-schedule', TRUE, FALSE)
ON CONFLICT (code) DO NOTHING;