-- Active: 1774525260748@@127.0.0.1@5432@thworld-auth-db@public
-- Auth Service Database Schema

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

-- Groups Table (Quản lý nhóm NSD)
DROP TABLE IF EXISTS groups CASCADE;
CREATE TABLE IF NOT EXISTS groups
(
    id                   UUID         NOT NULL DEFAULT gen_random_uuid(),
    code                 VARCHAR(100) NOT NULL,
    name                 VARCHAR(255) NOT NULL,
    full_access_api      BOOLEAN      NOT NULL DEFAULT FALSE,
    full_access_view     BOOLEAN      NOT NULL DEFAULT FALSE,
    enable_staff_queries BOOLEAN      NOT NULL DEFAULT FALSE,
    description          TEXT,
    status               VARCHAR(20)           DEFAULT 'A',
    created_at           TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by           VARCHAR(255) NOT NULL DEFAULT 'system',
    modified_at          TIMESTAMP WITHOUT TIME ZONE,
    modified_by          VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_groups_code UNIQUE (code)
);

-- User Group Mapping (Gán NSD vào nhóm NSD)
DROP TABLE IF EXISTS user_group_mapping CASCADE;
CREATE TABLE IF NOT EXISTS user_group_mapping
(
    user_id  UUID NOT NULL,
    group_id UUID NOT NULL,
    CONSTRAINT pk_user_group_mapping PRIMARY KEY (user_id, group_id),
    CONSTRAINT fk_user_group_mapping_on_user_id
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_user_group_mapping_on_group_id
        FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE CASCADE
);

-- API Connection Table (Danh mục API)
DROP TABLE IF EXISTS api_connections CASCADE;
CREATE TABLE IF NOT EXISTS api_connections
(
    id            UUID         NOT NULL DEFAULT gen_random_uuid(),
    service       VARCHAR(100) NOT NULL,
    controller    VARCHAR(100) NOT NULL,
    endpoint      VARCHAR(255) NOT NULL,
    access_level  VARCHAR(20)  NOT NULL,
    method        VARCHAR(50),
    description   VARCHAR(500),
    active_status VARCHAR(50)  NOT NULL DEFAULT 'A',
    PRIMARY KEY (id),
    CONSTRAINT uk_api_connections_service_controller_endpoint_method
        UNIQUE (service, controller, endpoint, method)
);

-- Role Permissions Mapping (Phân quyền api cho nhóm NSD)
DROP TABLE IF EXISTS role_api_permission CASCADE;
CREATE TABLE IF NOT EXISTS role_api_permission
(
    group_id          UUID NOT NULL,
    api_connection_id UUID NOT NULL,
    CONSTRAINT pk_role_api_permission PRIMARY KEY (group_id, api_connection_id),
    CONSTRAINT fk_role_api_permission_on_group_id
        FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE CASCADE,
    CONSTRAINT fk_role_api_permission_on_api_connection_id
        FOREIGN KEY (api_connection_id) REFERENCES api_connections (id) ON DELETE CASCADE
);

-- Portals define table (Danh mục cổng chức năng hệ thống)
DROP TABLE IF EXISTS portals CASCADE;
CREATE TABLE IF NOT EXISTS portals
(
    id          UUID         NOT NULL DEFAULT gen_random_uuid(),
    code        VARCHAR(100) NOT NULL,
    name_vi     VARCHAR(255) NOT NULL,
    name_en     VARCHAR(255) NOT NULL,
    title_vi    VARCHAR(255),
    title_en    VARCHAR(255),
    icon        VARCHAR(100),
    base_path   VARCHAR(255) NOT NULL,
    sort_order  INTEGER,
    description TEXT,
    status      VARCHAR(50)  NOT NULL,
    created_at  TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255) NOT NULL DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_portals_on_code UNIQUE (code)
);

-- View function define table (Danh mục chức năng trên ui)
DROP TABLE IF EXISTS view_functions CASCADE;
CREATE TABLE IF NOT EXISTS view_functions
(
    id           UUID                        NOT NULL DEFAULT gen_random_uuid(),
    code         VARCHAR(100)                NOT NULL,
    name_vi      VARCHAR(255)                NOT NULL,
    name_en      VARCHAR(255)                NOT NULL DEFAULT '',
    title_vi     VARCHAR(255),
    title_en     VARCHAR(255),
    route_path   VARCHAR(255),
    access_level VARCHAR(50)                 NOT NULL,
    status       VARCHAR(50)                 NOT NULL DEFAULT 'A',
    description  VARCHAR(300),
    parent_id    UUID,
    portal_id    UUID,
    icon         VARCHAR(100),
    sort_order   INTEGER,
    func_type    VARCHAR(50),
    created_at   TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by   VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at  TIMESTAMP WITHOUT TIME ZONE,
    modified_by  VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_view_functions_code UNIQUE (code),
    CONSTRAINT fk_view_functions_on_parent_id
        FOREIGN KEY (parent_id) REFERENCES view_functions (id) ON DELETE CASCADE,
    CONSTRAINT fk_view_functions_on_portal_id
        FOREIGN KEY (portal_id) REFERENCES portals (id) ON DELETE SET NULL
);

-- Role Permissions Mapping (Phân quyền view chức năng cho nhóm NSD)
DROP TABLE IF EXISTS role_view_func_permission CASCADE;
CREATE TABLE IF NOT EXISTS role_view_func_permission
(
    group_id     UUID NOT NULL,
    view_func_id UUID NOT NULL,
    CONSTRAINT pk_role_view_func_permission PRIMARY KEY (group_id, view_func_id),
    CONSTRAINT fk_role_view_func_permission_on_group_id
        FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE CASCADE,
    CONSTRAINT fk_role_view_func_permission_on_view_func_id
        FOREIGN KEY (view_func_id) REFERENCES view_functions (id) ON DELETE CASCADE
);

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

-- Table session_access_token
DROP TABLE IF EXISTS session_access_token CASCADE;
CREATE TABLE IF NOT EXISTS session_access_token
(
    id         UUID                        NOT NULL DEFAULT gen_random_uuid(),
    session_id UUID                        NOT NULL,
    token_id   VARCHAR(100)                NOT NULL,
    expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    is_revoked BOOLEAN                     NOT NULL DEFAULT FALSE,
    revoked_at TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_session_access_token_on_token_id UNIQUE (token_id),
    CONSTRAINT fk_session_access_token_on_session_id
        FOREIGN KEY (session_id) REFERENCES user_session (id) ON DELETE CASCADE
);

-- Enforce tối đa 1 active token / session ở tầng DB
CREATE UNIQUE INDEX udx_one_active_token_per_session
    ON session_access_token (session_id)
    WHERE (is_revoked = FALSE);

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
