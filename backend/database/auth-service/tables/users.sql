-- Users Table (Quản lý NSD)
DROP TABLE IF EXISTS users CASCADE;
CREATE TABLE IF NOT EXISTS users
(
    id                    UUID                        NOT NULL DEFAULT gen_random_uuid(),
    username              VARCHAR(100)                NOT NULL,
    password              VARCHAR(255)                NOT NULL,
    full_name             VARCHAR(255),
    email                 VARCHAR(255),
    phone                 VARCHAR(20),
    avatar_url            VARCHAR(500),
    status                VARCHAR(20)                 NOT NULL DEFAULT 'A',
    must_change_password  BOOLEAN                     NOT NULL DEFAULT FALSE,
    password_changed_at   TIMESTAMP WITHOUT TIME ZONE,
    password_changed_by   VARCHAR(255),
    password_expires_at   TIMESTAMP WITHOUT TIME ZONE,
    failed_login_attempts INTEGER                     NOT NULL DEFAULT 0,
    last_failed_login_at  TIMESTAMP WITHOUT TIME ZONE,
    locked_until          TIMESTAMP WITHOUT TIME ZONE,
    created_at            TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by            VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at           TIMESTAMP WITHOUT TIME ZONE,
    modified_by           VARCHAR(255),
    deleted_by            VARCHAR(255),
    deleted_at            TIMESTAMP WITHOUT TIME ZONE,
    PRIMARY KEY (id)
);
