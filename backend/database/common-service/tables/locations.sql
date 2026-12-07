-- Hierarchical Locations Table (Danh mục địa điểm đệ quy)
DROP TABLE IF EXISTS locations CASCADE;
CREATE TABLE IF NOT EXISTS locations
(
    id              UUID                        NOT NULL DEFAULT gen_random_uuid(),
    name_vn         VARCHAR(255)                NOT NULL,
    name_en         VARCHAR(255)                NOT NULL,
    name_normalized VARCHAR(255)                NOT NULL,
    level           VARCHAR(50)                 NOT NULL, -- e.g., 'CTR', 'CTY', 'PRO', 'DIS', 'WAR'
    parent_id       UUID,
    created_at      TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)                NOT NULL DEFAULT 'system',
    modified_at     TIMESTAMP WITHOUT TIME ZONE,
    modified_by     VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_locations_on_name_level_parent UNIQUE (name_normalized, level, parent_id),
    CONSTRAINT fk_locations_parent
        FOREIGN KEY (parent_id) REFERENCES locations (id) ON DELETE CASCADE
);

CREATE INDEX idx_locations_on_name_normalized ON locations (name_normalized);
