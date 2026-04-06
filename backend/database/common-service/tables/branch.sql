-- Facilities Table (Cơ sở vui chơi / Chi nhánh)
DROP TABLE IF EXISTS branch;
CREATE TABLE IF NOT EXISTS branch
(
    id          UUID                NOT NULL DEFAULT gen_random_uuid(),
    code        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255)        NOT NULL,
    level       VARCHAR(50)         NOT NULL,
    location_id UUID,
    status      VARCHAR(50)                              DEFAULT 'A',
    created_at  TIMESTAMP WITHOUT TIME ZONE         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)        NOT NULL             DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    PRIMARY KEY (id)
);

ALTER TABLE branch ADD CONSTRAINT fk_branch_on_location_id
    FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE SET NULL;