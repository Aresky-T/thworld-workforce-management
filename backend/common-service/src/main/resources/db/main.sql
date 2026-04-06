-- System Variables Table
DROP TABLE IF EXISTS sysvars;
CREATE TABLE sysvars
(
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    var_name        VARCHAR(255) UNIQUE NOT NULL,
    var_value       VARCHAR(2000)       NOT NULL, -- Recommended for structured metrics (Staffing/Flux)
    var_description VARCHAR(300)
);

-- Universal Static Categories Table
DROP TABLE IF EXISTS static_categories;
CREATE TABLE static_categories
(
    id          UUID PRIMARY KEY             DEFAULT gen_random_uuid(),
    type        VARCHAR(50)         NOT NULL, -- ZONE, SKILL, POSITION, LOCATION, FACILITY, SHIFT, WORKFLOW
    code        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255)        NOT NULL,
    parent_id   UUID REFERENCES static_categories (id) ON DELETE CASCADE,
    description TEXT,
    created_at  TIMESTAMPTZ         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)        NOT NULL DEFAULT 'system',
    modified_at TIMESTAMPTZ,
    modified_by VARCHAR(255)
);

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

-- Function define table (Danh mục chức năng)
DROP TABLE IF EXISTS wf_functions;
CREATE TABLE IF NOT EXISTS wf_functions
(
    id          UUID PRIMARY KEY             DEFAULT gen_random_uuid(),
    code        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255)        NOT NULL,
    detail_url  VARCHAR(255)        NOT NULL,
    status      VARCHAR(50)         NOT NULL DEFAULT 'A',
    description VARCHAR(300)
);

-- Hierarchical Locations Table (Danh mục địa điểm đệ quy)
CREATE TABLE IF NOT EXISTS locations
(
    id          UUID                NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    -- code        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255) UNIQUE NOT NULL,
    level       VARCHAR(50)         NOT NULL, -- e.g., 'COUNTRY', 'PROVINCE', 'DISTRICT', 'WARD'
    parent_id   UUID REFERENCES locations (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)        NOT NULL             DEFAULT 'system',
    modified_at TIMESTAMPTZ,
    modified_by VARCHAR(255)
);

-- Facilities Table (Cơ sở vui chơi / Chi nhánh)
DROP TABLE IF EXISTS user_branch;
CREATE TABLE IF NOT EXISTS user_branch
(
    id          UUID                NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255)        NOT NULL,
    level       VARCHAR(50)         NOT NULL,
    location_id UUID,
    status      VARCHAR(50)                              DEFAULT 'A',
    created_at  TIMESTAMPTZ         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)        NOT NULL             DEFAULT 'system',
    modified_at TIMESTAMPTZ,
    modified_by VARCHAR(255)
);

ALTER TABLE user_branch
    ADD CONSTRAINT fk_user_branch_on_location_id
        FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE SET NULL;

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
    branch_id   UUID,
    created_at  TIMESTAMPTZ         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)        NOT NULL             DEFAULT 'system',
    modified_at TIMESTAMPTZ,
    modified_by VARCHAR(255)
);
ALTER TABLE users
    ADD CONSTRAINT fK_users_on_branch_id
        FOREIGN KEY (branch_id) REFERENCES user_branch (id) ON DELETE SET NULL;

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
    created_at  TIMESTAMPTZ  NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255) NOT NULL             DEFAULT 'system',
    modified_at TIMESTAMPTZ,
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
DROP TABLE IF EXISTS role_wf_func_permission;
CREATE TABLE IF NOT EXISTS role_wf_func_permission
(
    group_id   UUID NOT NULL,
    wf_func_id UUID NOT NULL,
    PRIMARY KEY (group_id, wf_func_id),
    CONSTRAINT fk_role_api_permission_on_group_id
    FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE CASCADE,
    CONSTRAINT fk_role_api_permission_on_wf_func_id
    FOREIGN KEY (wf_func_id) REFERENCES wf_functions (id) ON DELETE CASCADE
);