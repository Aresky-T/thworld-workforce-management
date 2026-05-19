-- Active: 1774525260748@@127.0.0.1@5432@thworld-auth-db@public
-- User branch table
DROP TABLE IF EXISTS user_branch;
CREATE TABLE IF NOT EXISTS user_branch (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL, -- FK -> user(id)
    branch_id UUID NOT NULL, -- FK -> branch(cross-services)
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_user_branch_on_user_id_branch_id UNIQUE (user_id, branch_id)
);

ALTER TABLE user_branch
    ADD CONSTRAINT fk_user_branch_on_user_id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;