-- Position Table (Chức vụ)
DROP TABLE IF EXISTS positions;
CREATE TABLE IF NOT EXISTS positions (
  id            UUID         NOT NULL DEFAULT gen_random_uuid(),
  code          VARCHAR(50)     NOT NULL,
  name          VARCHAR(100)    NOT NULL,
  description   VARCHAR(1000)   ,
  created_at    TIMESTAMP WITHOUT TIME ZONE         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
  created_by    VARCHAR(255)        NOT NULL             DEFAULT 'system',
  modified_at   TIMESTAMP WITHOUT TIME ZONE,
  modified_by   VARCHAR(255),
  PRIMARY KEY (id),
  CONSTRAINT uk_positions_code UNIQUE (code)
);