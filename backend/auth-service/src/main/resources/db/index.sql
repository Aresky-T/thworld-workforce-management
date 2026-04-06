-- Table user_session
DROP TABLE IF EXISTS user_session;
CREATE TABLE IF NOT EXISTS user_session
(
    id               UUID                        NOT NULL DEFAULT gen_random_uuid(),
    user_id          UUID                        NOT NULL,
    role             VARCHAR(100),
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
    CONSTRAINT uk_user_session_on_session_token UNIQUE (session_token)
    );

CREATE INDEX idx_user_session_user_id ON user_session (user_id);

-- Table session_access_token
DROP TABLE IF EXISTS session_access_token;
CREATE TABLE session_access_token
(
    id         UUID                        NOT NULL DEFAULT gen_random_uuid(),
    session_id UUID                        NOT NULL,
    token_id   VARCHAR(100)                NOT NULL,
    expires_at TIMESTAMP                   NOT NULL,
    is_revoked BOOLEAN                     NOT NULL DEFAULT FALSE,
    revoked_at TIMESTAMP                   NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_session_access_token_on_token_id UNIQUE (token_id),
    CONSTRAINT fk_session_access_token_on_session_id FOREIGN KEY (session_id) REFERENCES user_session (id) ON DELETE CASCADE
);

-- Enforce tối đa 1 active token / session ở tầng DB
CREATE UNIQUE INDEX udx_one_active_token_per_session
    ON session_access_token (session_id) WHERE is_revoked = FALSE;