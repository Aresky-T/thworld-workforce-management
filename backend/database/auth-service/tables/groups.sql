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
