-- User Device Table (Quản lý thiết bị đăng nhập của NSD)
DROP TABLE IF EXISTS user_device CASCADE;
CREATE TABLE IF NOT EXISTS user_device
(
    id             UUID                        NOT NULL DEFAULT gen_random_uuid(),
    user_id        UUID                        NOT NULL,
    device_id      VARCHAR(100)                NOT NULL,
    device_name    VARCHAR(150),
    is_custom_name BOOLEAN                     NOT NULL DEFAULT FALSE,
    device_type    VARCHAR(30)                 NOT NULL DEFAULT 'UNKNOWN',
    browser        VARCHAR(100),
    os             VARCHAR(100),
    last_ip        VARCHAR(100),
    user_agent     VARCHAR(1000),
    fingerprint    VARCHAR(128),
    is_trusted     BOOLEAN                     NOT NULL DEFAULT FALSE,
    is_blocked     BOOLEAN                     NOT NULL DEFAULT FALSE,
    first_login_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    last_active_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    created_at     TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_at    TIMESTAMP WITHOUT TIME ZONE,
    PRIMARY KEY (id),
    CONSTRAINT uk_user_device_user_id_device_id UNIQUE (user_id, device_id),
    CONSTRAINT fk_user_device_on_user_id
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_user_device_user_id ON user_device (user_id);
CREATE INDEX idx_user_device_last_active ON user_device (user_id, last_active_at DESC);
