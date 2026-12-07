-- ============================================================
-- 1. NOTIFICATION TEMPLATES
-- Lưu mẫu thông báo theo từng loại sự kiện
-- ============================================================
DROP TABLE IF EXISTS notification_templates CASCADE;
CREATE TABLE IF NOT EXISTS notification_templates
(
    id                  UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code                VARCHAR(100) UNIQUE         NOT NULL,
    name                VARCHAR(100)                NOT NULL,
    description         TEXT,
    title_template      VARCHAR(255)                NOT NULL, -- Template hỗ trợ placeholder: {{managerName}}, {{weekRange}}...
    body_template       TEXT                        NOT NULL,
    entity_type         VARCHAR(100)                NOT NULL, -- SCHEDULE, SHIFT, LEAVE_REQUEST, SHIFT_SWAP_REQUEST...
    action_url_template VARCHAR(500),
    supports_in_app     BOOLEAN                     NOT NULL DEFAULT TRUE,
    supports_email      BOOLEAN                     NOT NULL DEFAULT FALSE,
    scope               VARCHAR(50),
    created_at          TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at         TIMESTAMP WITHOUT TIME ZONE,
    modified_by         VARCHAR(255),
    PRIMARY KEY (id)
);

-- ============================================================
-- 2. NOTIFICATION TEMPLATE KEYWORDS
-- Danh sách placeholder hợp lệ của từng template
-- ============================================================
DROP TABLE IF EXISTS notification_template_keywords CASCADE;
CREATE TABLE IF NOT EXISTS notification_template_keywords
(
    id          UUID         NOT NULL DEFAULT gen_random_uuid(),
    template_id UUID         NOT NULL,
    keyword     VARCHAR(50)  NOT NULL,
    description VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT fk_template_keywords_template
        FOREIGN KEY (template_id) REFERENCES notification_templates (id) ON DELETE CASCADE
);

CREATE INDEX idx_template_keywords_template_id ON notification_template_keywords (template_id);

-- ============================================================
-- 3. NOTIFICATIONS
-- Mỗi row = 1 thông báo gửi đến 1 user cụ thể
-- ============================================================
DROP TABLE IF EXISTS notifications CASCADE;
CREATE TABLE IF NOT EXISTS notifications
(
    id                  UUID                        NOT NULL DEFAULT gen_random_uuid(),
    receiver_id         UUID                        NOT NULL,
    receiver_group_code VARCHAR(100),
    template_id         UUID                        NOT NULL,
    entity_id           UUID,
    title               VARCHAR(255)                NOT NULL,
    message             TEXT                        NOT NULL,
    action_url          TEXT,
    sender_id           UUID,
    sender_type         VARCHAR(50),
    group_key           VARCHAR(50),
    seen_at             TIMESTAMP WITHOUT TIME ZONE,
    read_at             TIMESTAMP WITHOUT TIME ZONE,
    expires_at          TIMESTAMP WITHOUT TIME ZONE,
    priority            SMALLINT                    NOT NULL DEFAULT 0,
    status              VARCHAR(20)                 NOT NULL,
    created_at          TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_notifications_template
        FOREIGN KEY (template_id) REFERENCES notification_templates (id) ON DELETE RESTRICT
);

CREATE INDEX idx_notifications_receiver_id ON notifications (receiver_id);
CREATE INDEX idx_notifications_user_unseen ON notifications (receiver_id, created_at DESC) WHERE seen_at IS NULL;
CREATE INDEX idx_notifications_user_unread ON notifications (receiver_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_group_key ON notifications (receiver_id, group_key) WHERE group_key IS NOT NULL;

-- ============================================================
-- 4. NOTIFICATION DELIVERIES
-- Track trạng thái gửi thực tế qua từng kênh (IN_APP, EMAIL)
-- ============================================================
DROP TABLE IF EXISTS notification_deliveries CASCADE;
CREATE TABLE IF NOT EXISTS notification_deliveries
(
    id              UUID        NOT NULL DEFAULT gen_random_uuid(),
    notification_id UUID        NOT NULL,
    channel         VARCHAR(20) NOT NULL,
    status          VARCHAR(20) NOT NULL,
    sent_at         TIMESTAMP WITHOUT TIME ZONE,
    failed_at       TIMESTAMP WITHOUT TIME ZONE,
    retry_count     SMALLINT    NOT NULL DEFAULT 0,
    error_message   TEXT,
    PRIMARY KEY (id),
    CONSTRAINT fk_deliveries_notification
        FOREIGN KEY (notification_id) REFERENCES notifications (id) ON DELETE CASCADE
);

CREATE INDEX idx_deliveries_notification_id ON notification_deliveries (notification_id);

-- ============================================================
-- 5. NOTIFICATION PREFERENCES
-- User tự bật/tắt từng loại thông báo theo group_code và template
-- ============================================================
DROP TABLE IF EXISTS notification_preferences CASCADE;
CREATE TABLE IF NOT EXISTS notification_preferences
(
    user_id     UUID                        NOT NULL,
    group_code  VARCHAR(100)                NOT NULL,
    template_id UUID                        NOT NULL,
    is_enabled  BOOLEAN                     NOT NULL DEFAULT TRUE,
    updated_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_notification_preferences PRIMARY KEY (user_id, group_code, template_id),
    CONSTRAINT fk_preferences_template
        FOREIGN KEY (template_id) REFERENCES notification_templates (id) ON DELETE CASCADE
);
