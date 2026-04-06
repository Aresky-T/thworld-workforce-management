-- Users Table (Quản lý NSD)
DROP TABLE IF EXISTS users;
CREATE TABLE IF NOT EXISTS users
(
    id          UUID                NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    username    VARCHAR(100) UNIQUE NOT NULL,
    password    VARCHAR(255)        NOT NULL,
    full_name   VARCHAR(255),
    email       VARCHAR(255),
    phone       VARCHAR(20),
    avatar_url  VARCHAR(500),
    status      VARCHAR(20)                              DEFAULT 'A',
    -- branch_id   UUID,
    created_at  TIMESTAMP WITHOUT TIME ZONE         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)        NOT NULL             DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255)
);