-- Skills table (Danh mục Kỹ năng)
DROP TABLE IF EXISTS skills;
CREATE TABLE IF NOT EXISTS skills (
  id            UUID         NOT NULL DEFAULT gen_random_uuid(),
  code          VARCHAR(50)     NOT NULL,
  name          VARCHAR(255)    NOT NULL,
  -- category      VARCHAR(100), -- Phân nhóm kỹ năng: RIDE_OPERATION, FOOD_SERVICE, SAFETY, CUSTOMER_SERVICE...
  status        VARCHAR(50)     NOT NULL DEFAULT 'A',
  description   TEXT,
  created_at    TIMESTAMP WITHOUT TIME ZONE         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
  created_by    VARCHAR(255)        NOT NULL             DEFAULT 'system',
  modified_at   TIMESTAMP WITHOUT TIME ZONE,
  modified_by   VARCHAR(255),
  PRIMARY KEY (id),
  CONSTRAINT uk_skills_code UNIQUE (code)
);
