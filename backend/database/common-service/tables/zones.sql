-- Zones table (Danh mục Phân khu (Zones) trong cơ sở vui chơi)
DROP TABLE IF EXISTS zones;
CREATE TABLE IF NOT EXISTS zones (
  id            UUID         NOT NULL DEFAULT gen_random_uuid(),
  code          VARCHAR(50)     NOT NULL,
  name          VARCHAR(255)    NOT NULL,
  branch_id     UUID NOT NULL,
  parent_id     UUID REFERENCES zones (id) ON DELETE CASCADE,
  -- zone_type   VARCHAR(100) NOT NULL, -- THRILL_RIDES, KIDS_ZONE, FOOD_COURT, TICKETING, RESTROOM, MAINTENANCE...
  capacity      INTEGER, -- Sức chứa tối đa (khách) hiện tại
  description   TEXT,
  status        VARCHAR(50)     NOT NULL DEFAULT 'A',
  created_at    TIMESTAMP WITHOUT TIME ZONE         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
  created_by    VARCHAR(255)        NOT NULL             DEFAULT 'system',
  modified_at   TIMESTAMP WITHOUT TIME ZONE,
  modified_by   VARCHAR(255),
  PRIMARY KEY (id),
  CONSTRAINT uk_zones_code UNIQUE (code),
  CONSTRAINT fk_zones_on_branch_id
    FOREIGN KEY (branch_id) REFERENCES branch (id) ON DELETE CASCADE
);

CREATE INDEX idx_zones_on_branch_id ON zones (branch_id);