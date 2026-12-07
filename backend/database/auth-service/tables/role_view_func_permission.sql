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
