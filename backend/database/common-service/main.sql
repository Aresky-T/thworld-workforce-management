-- Active: 1774525260748@@127.0.0.1@5432@thworld-common-db@public
-- Common Service Database Schema

-- Hierarchical Locations Table (Danh mục địa điểm đệ quy)
DROP TABLE IF EXISTS locations CASCADE;
CREATE TABLE IF NOT EXISTS locations
(
    id              UUID                        NOT NULL DEFAULT gen_random_uuid(),
    name_vn         VARCHAR(255)                NOT NULL,
    name_en         VARCHAR(255)                NOT NULL,
    name_normalized VARCHAR(255)                NOT NULL,
    level           VARCHAR(50)                 NOT NULL, -- e.g., 'CTR', 'CTY', 'PRO', 'DIS', 'WAR'
    parent_id       UUID,
    created_at      TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at     TIMESTAMP WITHOUT TIME ZONE,
    modified_by     VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_locations_on_name_level_parent UNIQUE (name_normalized, level, parent_id),
    CONSTRAINT fk_locations_parent
        FOREIGN KEY (parent_id) REFERENCES locations (id) ON DELETE CASCADE
);

CREATE INDEX idx_locations_on_name_normalized ON locations (name_normalized);

-- Facilities Table (Cơ sở vui chơi / Chi nhánh)
DROP TABLE IF EXISTS branch CASCADE;
CREATE TABLE IF NOT EXISTS branch
(
    id          UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code        VARCHAR(100) UNIQUE         NOT NULL,
    name        VARCHAR(255)                NOT NULL,
    level       VARCHAR(50)                 NOT NULL,
    location_id UUID,
    status      VARCHAR(50)                          DEFAULT 'A',
    created_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT fk_branch_on_location_id
        FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE SET NULL
);

-- Zones table (Danh mục Phân khu (Zones) trong cơ sở vui chơi)
DROP TABLE IF EXISTS zones CASCADE;
CREATE TABLE IF NOT EXISTS zones
(
    id          UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code        VARCHAR(50) UNIQUE          NOT NULL,
    name        VARCHAR(255)                NOT NULL,
    branch_id   UUID                        NOT NULL,
    parent_id   UUID,
    capacity    INTEGER, -- Sức chứa tối đa (khách) hiện tại
    description TEXT,
    status      VARCHAR(50)                 NOT NULL DEFAULT 'A',
    created_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT fk_zones_on_branch_id
        FOREIGN KEY (branch_id) REFERENCES branch (id) ON DELETE CASCADE,
    CONSTRAINT fk_zones_on_parent_id
        FOREIGN KEY (parent_id) REFERENCES zones (id) ON DELETE CASCADE
);

CREATE INDEX idx_zones_on_branch_id ON zones (branch_id);

-- Shifts table (Danh mục Ca làm việc)
DROP TABLE IF EXISTS shifts CASCADE;
CREATE TABLE IF NOT EXISTS shifts
(
    id             UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code           VARCHAR(50)                 NOT NULL, -- Mã ca làm việc, VD: SHIFT_01, v.v.
    name           VARCHAR(255)                NOT NULL, -- VD: Ca sáng, Ca chiều, Ca tối, Ca ngày, Ca đêm, Ca gãy, Ca OT, v.v.
    start_time     TIME                        NOT NULL, -- Giờ bắt đầu ca
    end_time       TIME                        NOT NULL, -- Giờ kết thúc ca
    duration_hours DECIMAL(4, 2)               NOT NULL, -- Số giờ (tự tính hoặc nhập)
    shift_type     VARCHAR(50)                 NOT NULL, -- Loại ca: MORNING, AFTERNOON, NIGHT, FULL_DAY, REGULAR, OVERTIME, SPLIT, v.v.
    break_minutes  INTEGER                              DEFAULT 0, -- Số phút nghỉ giữa ca
    branch_id      UUID                        NOT NULL,
    color_code     VARCHAR(50)                 NOT NULL, -- Màu sắc hiển thị trên UI
    status         VARCHAR(50)                 NOT NULL DEFAULT 'A',
    created_at     TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by     VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at    TIMESTAMP WITHOUT TIME ZONE,
    modified_by    VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_shifts_code_branch UNIQUE (code, branch_id),
    CONSTRAINT fk_shifts_on_branch_id
        FOREIGN KEY (branch_id) REFERENCES branch (id) ON DELETE CASCADE
);

CREATE INDEX idx_shifts_on_branch_id ON shifts (branch_id);

-- Position Table (Chức vụ)
DROP TABLE IF EXISTS positions CASCADE;
CREATE TABLE IF NOT EXISTS positions
(
    id          UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code        VARCHAR(50) UNIQUE          NOT NULL,
    name        VARCHAR(100)                NOT NULL,
    description VARCHAR(1000),
    created_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    PRIMARY KEY (id)
);

-- Skills table (Danh mục Kỹ năng)
DROP TABLE IF EXISTS skills CASCADE;
CREATE TABLE IF NOT EXISTS skills
(
    id          UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code        VARCHAR(50) UNIQUE          NOT NULL,
    name        VARCHAR(255)                NOT NULL,
    status      VARCHAR(50)                 NOT NULL DEFAULT 'A',
    description TEXT,
    created_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    PRIMARY KEY (id)
);

-- Position Skills mapping table (Bảng ánh xạ kỹ năng bắt buộc cho từng chức vụ)
DROP TABLE IF EXISTS position_skills CASCADE;
CREATE TABLE IF NOT EXISTS position_skills
(
    position_id UUID NOT NULL,
    skill_id    UUID NOT NULL,
    mandatory   BOOLEAN,
    CONSTRAINT pk_position_skills PRIMARY KEY (position_id, skill_id),
    CONSTRAINT fk_position_skills_on_position_id
        FOREIGN KEY (position_id) REFERENCES positions (id) ON DELETE CASCADE,
    CONSTRAINT fk_position_skills_on_skill_id
        FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
);

CREATE INDEX idx_position_skills_on_position_id ON position_skills (position_id);
CREATE INDEX idx_position_skills_on_skill_id ON position_skills (skill_id);

-- Staff Table (Nhân viên)
DROP TABLE IF EXISTS staffs CASCADE;
CREATE TABLE IF NOT EXISTS staffs
(
    id                   UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code                 VARCHAR(50) UNIQUE          NOT NULL,
    full_name            VARCHAR(255)                NOT NULL,
    full_name_normalized VARCHAR(255)                NOT NULL,
    avatar_url           VARCHAR(500),
    gender               VARCHAR(50)                 NOT NULL,
    date_of_birth        DATE                        NOT NULL,
    email                VARCHAR(100) UNIQUE         NOT NULL,
    phone                VARCHAR(20) UNIQUE          NOT NULL,
    address              VARCHAR(255)                NOT NULL,
    status               VARCHAR(50)                 NOT NULL,
    branch_id            UUID,
    account_id           UUID,
    position_id          UUID,
    created_at           TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by           VARCHAR(50)                 NOT NULL DEFAULT 'admin',
    modified_at          TIMESTAMP WITHOUT TIME ZONE,
    modified_by          VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT fk_staffs_on_branch_id
        FOREIGN KEY (branch_id) REFERENCES branch (id),
    CONSTRAINT fk_staffs_on_position_id
        FOREIGN KEY (position_id) REFERENCES positions (id) ON DELETE SET NULL
);

CREATE INDEX idx_staffs_on_branch_id ON staffs (branch_id);
CREATE INDEX idx_staffs_on_position_id ON staffs (position_id);

-- Staff contracts table (Bảng hợp đồng lao động của nhân viên)
DROP TABLE IF EXISTS staff_contracts CASCADE;
CREATE TABLE IF NOT EXISTS staff_contracts
(
    id                 UUID                        NOT NULL DEFAULT gen_random_uuid(),
    staff_id           UUID                        NOT NULL,
    contract_number    VARCHAR(255)                NOT NULL, -- Số hợp đồng
    contract_type      VARCHAR(50)                 NOT NULL, -- FULL_TIME, PART_TIME, PROBATION, SEASONAL, v.v.
    effective_from     DATE                        NOT NULL, -- Ngày bắt đầu hợp đồng
    effective_to       DATE                        NOT NULL, -- Ngày kết thúc hợp đồng
    max_hours_per_week DECIMAL(5, 2)               NOT NULL DEFAULT 40, -- Số giờ làm việc tối đa mỗi tuần
    min_hours_per_week DECIMAL(5, 2)               NOT NULL DEFAULT 0, -- Số giờ làm việc tối thiểu mỗi tuần
    status             VARCHAR(50)                 NOT NULL, -- Trạng thái hợp đồng
    created_at         TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by         VARCHAR(50)                 NOT NULL DEFAULT 'admin',
    modified_at        TIMESTAMP WITHOUT TIME ZONE,
    modified_by        VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT uk_staff_contracts_on_staff_id_and_contract_number UNIQUE (staff_id, contract_number),
    CONSTRAINT fk_staff_contracts_on_staff_id
        FOREIGN KEY (staff_id) REFERENCES staffs (id) ON DELETE CASCADE
);

CREATE INDEX idx_staff_contracts_on_staff_id ON staff_contracts (staff_id);

-- Notification Templates Table (Lưu mẫu thông báo theo từng loại sự kiện)
DROP TABLE IF EXISTS notification_templates CASCADE;
CREATE TABLE IF NOT EXISTS notification_templates
(
    id                  UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code                VARCHAR(100) UNIQUE         NOT NULL,
    name                VARCHAR(100)                NOT NULL,
    description         TEXT,
    title_template      VARCHAR(255)                NOT NULL,
    body_template       TEXT                        NOT NULL,
    entity_type         VARCHAR(100)                NOT NULL,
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

-- Notification Template Keywords Table (Danh sách placeholder hợp lệ của từng template)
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

-- Notifications Table (Mỗi row = 1 thông báo gửi đến 1 user cụ thể)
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

-- Notification Deliveries Table (Track trạng thái gửi thực tế qua từng kênh)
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

-- Notification Preferences Table (User tự bật/tắt từng loại thông báo theo group_code và template)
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

-- Group Notification Permissions Table (Phân quyền nhận/gửi thông báo theo nhóm NSD)
DROP TABLE IF EXISTS group_notification_permissions CASCADE;
CREATE TABLE IF NOT EXISTS group_notification_permissions
(
    id              UUID         NOT NULL DEFAULT gen_random_uuid(),
    group_code      VARCHAR(100) NOT NULL,
    template_id     UUID         NOT NULL,
    permission_type VARCHAR(50)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_group_notification_permissions UNIQUE (group_code, template_id, permission_type),
    CONSTRAINT fk_group_notification_permissions_on_template
        FOREIGN KEY (template_id) REFERENCES notification_templates (id)
);
