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
