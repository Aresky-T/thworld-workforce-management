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
