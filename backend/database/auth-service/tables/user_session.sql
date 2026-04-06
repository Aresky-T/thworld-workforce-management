-- Table user_session
DROP TABLE IF EXISTS user_session;
CREATE TABLE IF NOT EXISTS user_session
(
    id               UUID                        NOT NULL DEFAULT gen_random_uuid(),
    user_id          UUID                        NOT NULL,
    role             VARCHAR(100) NOT NULL,
    login_at         TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    session_token    VARCHAR(255)                NOT NULL,
    expires_at       TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    active_status    VARCHAR(50)                 NOT NULL,
    last_used_at     TIMESTAMP WITHOUT TIME ZONE NULL,
    ip_address       VARCHAR(100),
    user_agent       VARCHAR(255),
    created_at       TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_modified_at TIMESTAMP WITHOUT TIME ZONE NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_user_session_on_session_token UNIQUE (session_token),
    CONSTRAINT fk_user_session_on_user_id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );

CREATE INDEX idx_user_session_user_id ON user_session (user_id);