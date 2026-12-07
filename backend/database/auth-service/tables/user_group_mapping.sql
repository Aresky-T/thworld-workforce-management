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
