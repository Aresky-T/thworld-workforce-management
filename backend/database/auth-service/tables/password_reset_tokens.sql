-- Password reset tokens table (Bảng lưu token hỗ trợ reset password)
DROP TABLE IF EXISTS password_reset_tokens CASCADE;
CREATE TABLE IF NOT EXISTS password_reset_tokens
(
    id          UUID                        NOT NULL DEFAULT gen_random_uuid(),
    user_id     UUID                        NOT NULL,
    token       VARCHAR(255)                NOT NULL,
    expires_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    created_at  TIMESTAMP WITHOUT TIME ZONE          DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_password_reset_tokens_token UNIQUE (token),
    CONSTRAINT fk_password_reset_tokens_on_user_id
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
