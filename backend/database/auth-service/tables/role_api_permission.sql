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
