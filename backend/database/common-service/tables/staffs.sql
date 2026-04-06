-- Staff Table (Nhân viên)
DROP TABLE IF EXISTS staffs;
CREATE TABLE staffs (
  id                UUID NOT NULL DEFAULT gen_random_uuid(),
  code              VARCHAR(50)        NOT NULL,
  full_name         VARCHAR(255)       NOT NULL,
  avatar_url        VARCHAR(500),
  gender            VARCHAR(50)        NOT NULL,
  date_of_birth     DATE               NOT NULL,
  email             VARCHAR(100)       NOT NULL,
  phone             VARCHAR(20)        NOT NULL,
  address           VARCHAR(255)       NOT NULL,
  status            VARCHAR(50)        NOT NULL,
  branch_id         UUID NOT NULL,
  account_id        UUID,
  position_id       UUID,
  created_at        TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by        VARCHAR(50)        NOT NULL DEFAULT 'admin',
  modified_at       TIMESTAMP WITHOUT TIME ZONE,
  modified_by       VARCHAR(50),
  PRIMARY KEY (id),
  CONSTRAINT uk_staffs_on_code UNIQUE (code),
  CONSTRAINT uk_staffs_on_email UNIQUE (email),
  CONSTRAINT uk_staffs_on_phone UNIQUE (phone),
  CONSTRAINT fk_staffs_on_branch_id
    FOREIGN KEY (branch_id) REFERENCES branch (id),
  CONSTRAINT fk_staffs_on_position_id
    FOREIGN KEY (position_id) REFERENCES positions (id) ON DELETE SET NULL
);

CREATE INDEX idx_staffs_on_branch_id   ON staffs (branch_id);
CREATE INDEX idx_staffs_on_position_id   ON staffs (position_id);