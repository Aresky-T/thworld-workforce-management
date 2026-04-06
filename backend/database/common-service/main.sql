-- Active: 1774525260748@@127.0.0.1@5432@thworld-common-db@public

-- System Variables Table (Lưu các biến cấu hình hệ thống)
DROP TABLE IF EXISTS sysvars;
CREATE TABLE IF NOT EXISTS sysvars
(
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    var_name        VARCHAR(255) UNIQUE NOT NULL,
    var_value       VARCHAR(2000)       NOT NULL, -- Recommended for structured metrics (Staffing/Flux)
    var_description VARCHAR(300)
);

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

ALTER TABLE branch
    ADD CONSTRAINT fk_branch_on_location_id
        FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE SET NULL;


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

-- Staff contracts table (Bảng hợp đồng lao động của nhân viên)
DROP TABLE IF EXISTS staff_contracts;
CREATE TABLE staff_contracts (
  id                UUID NOT NULL DEFAULT gen_random_uuid(),
  staff_id          UUID NOT NULL,
  contract_number   VARCHAR(255)        NOT NULL, -- Số hợp đồng
  contract_type     VARCHAR(50)        NOT NULL, -- FULL_TIME, PART_TIME, PROBATION, SEASONAL, v.v.
  effective_from    DATE               NOT NULL, -- Ngày bắt đầu hợp đồng
  effective_to      DATE               NOT NULL, -- Ngày kết thúc hợp đồng
  max_hours_per_week DECIMAL(5,2) NOT NULL DEFAULT 40, -- Số giờ làm việc tối đa mỗi tuần
  min_hours_per_week DECIMAL(5,2) NOT NULL DEFAULT 0, -- Số giờ làm việc tối thiểu mỗi tuần
  status            VARCHAR(50)        NOT NULL, -- Trạng thái hợp đồng
  created_at        TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by        VARCHAR(50)        NOT NULL DEFAULT 'admin',
  modified_at       TIMESTAMP WITHOUT TIME ZONE,
  modified_by       VARCHAR(50),
  PRIMARY KEY (id),
  CONSTRAINT uk_staff_contracts_on_staff_id_and_contract_number UNIQUE (staff_id, contract_number),
  CONSTRAINT fk_staff_contracts_on_staff_id
    FOREIGN KEY (staff_id) REFERENCES staffs (id) ON DELETE CASCADE
);

CREATE INDEX idx_staff_contracts_on_staff_id ON staff_contracts (staff_id);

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

-- Staff Skills mapping table (Bảng ánh xạ kỹ năng của nhân viên)
DROP TABLE IF EXISTS staff_skills;
CREATE TABLE IF NOT EXISTS staff_skills (
    id            UUID         NOT NULL DEFAULT gen_random_uuid(),
    staff_id      UUID NOT NULL,
    skill_id      UUID NOT NULL,
    proficiency   VARCHAR(50)  NOT NULL, -- Cấp độ kỹ năng: BASIC, INTERMEDIATE, ADVANCED, EXPERT, v.v.
    PRIMARY KEY (id),
    CONSTRAINT uk_staff_skills_on_staff_id_and_skill_id UNIQUE (staff_id, skill_id),
    CONSTRAINT fk_staff_skills_on_staff_id
        FOREIGN KEY (staff_id) REFERENCES staffs (id) ON DELETE CASCADE,
    CONSTRAINT fk_staff_skills_on_skill_id
        FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
);

CREATE INDEX idx_staff_skills_on_staff_id ON staff_skills (staff_id);
CREATE INDEX idx_staff_skills_on_skill_id ON staff_skills (skill_id);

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


-- Shifts table (Danh mục Ca làm việc)
DROP TABLE IF EXISTS shifts;
CREATE TABLE IF NOT EXISTS shifts (
    id            UUID         NOT NULL DEFAULT gen_random_uuid(),
    code          VARCHAR(50)     NOT NULL, -- Mã ca làm việc, VD: SHIFT_01, v.v.
    name          VARCHAR(255)    NOT NULL, -- VD: Ca sáng, Ca chiều, Ca tối, Ca ngày, Ca đêm, Ca gãy, Ca OT, v.v.
    start_time    TIME            NOT NULL, -- Giờ bắt đầu ca
    end_time      TIME            NOT NULL, -- Giờ kết thúc ca
    duration_hours DECIMAL(4,2) NOT NULL, -- Số giờ (tự tính hoặc nhập)
    shift_type    VARCHAR(50)     NOT NULL, -- Loại ca: MORNING, AFTERNOON, NIGHT, FULL_DAY, REGULAR, OVERTIME, SPLIT, v.v.
    break_minutes INTEGER DEFAULT 0, -- Số phút nghỉ giữa ca
    branch_id     UUID NOT NULL,
    color_code    VARCHAR(50)     NOT NULL, -- Màu sắc hiển thị trên UI
    status        VARCHAR(50)     NOT NULL DEFAULT 'A',
    created_at    TIMESTAMP WITHOUT TIME ZONE         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by    VARCHAR(255)        NOT NULL             DEFAULT 'system',
    modified_at   TIMESTAMP WITHOUT TIME ZONE,
    modified_by   VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_shifts_code UNIQUE (code),
    CONSTRAINT fk_shifts_on_branch_id
        FOREIGN KEY (branch_id) REFERENCES branch (id) ON DELETE CASCADE
);

CREATE INDEX idx_shifts_on_branch_id ON shifts (branch_id);
