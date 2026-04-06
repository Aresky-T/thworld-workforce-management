-- Active: 1774525260748@@127.0.0.1@5432@thworld-auth-db@public
-- API Connection Table (Danh mục API)
DROP TABLE IF EXISTS api_connections;
CREATE TABLE IF NOT EXISTS api_connections
(
    id           UUID         NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    endpoint     VARCHAR(255) NOT NULL UNIQUE,
    access_level VARCHAR(20)  NOT NULL,
    method       VARCHAR(50),
    description  VARCHAR(500)
);

-- View function define table (Danh mục chức năng trên ui)
DROP TABLE IF EXISTS view_functions;
CREATE TABLE IF NOT EXISTS view_functions
(
    id          UUID PRIMARY KEY             DEFAULT gen_random_uuid(),
    code        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255)        NOT NULL,
    detail_url  VARCHAR(255)        NOT NULL,
    status      VARCHAR(50)         NOT NULL DEFAULT 'A',
    description VARCHAR(300)
);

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

-- Groups Table (Quản lý nhóm NSD)
DROP TABLE IF EXISTS groups;
CREATE TABLE IF NOT EXISTS groups
(
    id          UUID         NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255) NOT NULL,
    full_access_api BOOLEAN NOT NULL DEFAULT FALSE,
    full_access_view BOOLEAN NOT NULL DEFAULT FALSE,
    description TEXT,
    status      VARCHAR(20)                       DEFAULT 'A',
    created_at  TIMESTAMP WITHOUT TIME ZONE             DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255) NOT NULL             DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255)
);

-- User Group Mapping (Gán NSD vào nhóm NSD)
DROP TABLE IF EXISTS user_group_mapping;
CREATE TABLE IF NOT EXISTS user_group_mapping
(
    user_id  UUID NOT NULL,
    group_id UUID NOT NULL,
    PRIMARY KEY (user_id, group_id),
    CONSTRAINT fk_user_group_mapping_on_user_id
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_user_group_mapping_on_group_id
    FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE CASCADE
);

-- Role Permissions Mapping (Phân quyền api cho nhóm NSD)
DROP TABLE IF EXISTS role_api_permission;
CREATE TABLE IF NOT EXISTS role_api_permission
(
    group_id          UUID NOT NULL,
    api_connection_id UUID NOT NULL,
    PRIMARY KEY (group_id, api_connection_id),
    CONSTRAINT fk_role_api_permission_on_group_id
    FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE CASCADE,
    CONSTRAINT fk_role_api_permission_on_api_connection_id
    FOREIGN KEY (api_connection_id) REFERENCES api_connections (id) ON DELETE CASCADE
);

-- Role Permissions Mapping (Phân quyền view chức năng cho nhóm NSD)
DROP TABLE IF EXISTS role_view_func_permission;
CREATE TABLE IF NOT EXISTS role_view_func_permission
(
    group_id   UUID NOT NULL,
    view_func_id UUID NOT NULL,
    PRIMARY KEY (group_id, view_func_id),
    CONSTRAINT fk_role_view_func_permission_on_group_id
    FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE CASCADE,
    CONSTRAINT fk_role_view_func_permission_on_view_func_id
    FOREIGN KEY (view_func_id) REFERENCES view_functions (id) ON DELETE CASCADE
);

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