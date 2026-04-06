-- Table session_access_token
DROP TABLE IF EXISTS session_access_token;
CREATE TABLE session_access_token
(
    id         UUID                        NOT NULL DEFAULT gen_random_uuid(),
    session_id UUID                        NOT NULL,
    token_id   VARCHAR(100)                NOT NULL,
    expires_at TIMESTAMP WITHOUT TIME ZONE                   NOT NULL,
    is_revoked BOOLEAN                     NOT NULL DEFAULT FALSE,
    revoked_at TIMESTAMP WITHOUT TIME ZONE                   NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_session_access_token_on_token_id UNIQUE (token_id),
    CONSTRAINT fk_session_access_token_on_session_id FOREIGN KEY (session_id) REFERENCES user_session (id) ON DELETE CASCADE
);

-- Enforce tối đa 1 active token / session ở tầng DB
CREATE UNIQUE INDEX udx_one_active_token_per_session
    ON session_access_token (session_id) WHERE is_revoked = FALSE;