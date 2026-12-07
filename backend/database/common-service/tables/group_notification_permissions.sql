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
