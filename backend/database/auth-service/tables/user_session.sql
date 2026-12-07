-- Table user_session
DROP TABLE IF EXISTS user_session CASCADE;
CREATE TABLE IF NOT EXISTS user_session
(
    id               UUID                        NOT NULL DEFAULT gen_random_uuid(),
    user_id          UUID                        NOT NULL,
    role             VARCHAR(100),
    login_at         TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    session_token    VARCHAR(255)                NOT NULL,
    expires_at       TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    active_status    VARCHAR(50)                 NOT NULL,
    last_used_at     TIMESTAMP WITHOUT TIME ZONE,
    ip_address       VARCHAR(100),
    user_agent       VARCHAR(1000),
    device_id        UUID,
    created_at       TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_modified_at TIMESTAMP WITHOUT TIME ZONE,
    PRIMARY KEY (id),
    CONSTRAINT uk_user_session_on_session_token UNIQUE (session_token),
    CONSTRAINT fk_user_session_on_user_id
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_user_session_on_device_id
        FOREIGN KEY (device_id) REFERENCES user_device (id) ON DELETE SET NULL
);

CREATE INDEX idx_user_session_user_id ON user_session (user_id);
CREATE INDEX idx_user_session_device_id ON user_session (device_id);
