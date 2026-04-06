-- Hierarchical Locations Table (Danh mục địa điểm đệ quy)
DROP TABLE IF EXISTS locations;
CREATE TABLE IF NOT EXISTS locations (
    id          UUID                NOT NULL DEFAULT gen_random_uuid(),
    -- code        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255) UNIQUE NOT NULL,
    level       VARCHAR(50)         NOT NULL, -- e.g., 'COUNTRY', 'PROVINCE', 'DISTRICT', 'WARD'
    parent_id   UUID REFERENCES locations (id) ON DELETE CASCADE,
    created_at  TIMESTAMP WITHOUT TIME ZONE         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)        NOT NULL             DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    PRIMARY KEY (id)
);