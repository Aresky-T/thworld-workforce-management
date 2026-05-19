-- Active: 1774525260748@@127.0.0.1@5432@thworld-common-db@public
-- Hierarchical Locations Table (Danh mục địa điểm đệ quy)
DROP TABLE IF EXISTS locations;

CREATE TABLE IF NOT EXISTS locations (
    id          UUID                NOT NULL DEFAULT gen_random_uuid(),
    -- code        VARCHAR(100) UNIQUE NOT NULL,
    name_vn        VARCHAR(255)        NOT NULL,
    name_en        VARCHAR(255)        NOT NULL,
    name_normalized VARCHAR(255)        NOT NULL,
    level       VARCHAR(50)         NOT NULL, -- e.g., 'COUNTRY', 'PROVINCE', 'DISTRICT', 'WARD'
    parent_id   UUID REFERENCES locations (id) ON DELETE CASCADE,
    created_at  TIMESTAMP WITHOUT TIME ZONE         NOT NULL             DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)        NOT NULL             DEFAULT 'system',
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_locations_on_name_level_parent UNIQUE (name_normalized, level, parent_id)
);

CREATE INDEX idx_locations_on_name_normalized ON locations (name_normalized);

-- ============================================================
-- LEVEL 0: Country
-- ============================================================
INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Việt Nam', 'Vietnam', 'viet nam', 'CTR', NULL);

-- ============================================================
-- LEVEL 1: Cities / Provinces (parent = Việt Nam)
-- ============================================================
INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Hà Nội', 'Hanoi', 'ha noi', 'CTY',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Hồ Chí Minh', 'Ho Chi Minh', 'ho chi minh', 'CTY',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Đà Nẵng', 'Da Nang', 'da nang', 'CTY',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Hải Phòng', 'Hai Phong', 'hai phong', 'CTY',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Cần Thơ', 'Can Tho', 'can tho', 'CTY',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Hải Dương', 'Hai Duong', 'hai duong', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Thái Bình', 'Thai Binh', 'thai binh', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Nam Định', 'Nam Dinh', 'nam dinh', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Thái Nguyên', 'Thai Nguyen', 'thai nguyen', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Thanh Hóa', 'Thanh Hoa', 'thanh hoa', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Nghệ An', 'Nghe An', 'nghe an', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Hà Tĩnh', 'Ha Tinh', 'ha tinh', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quảng Bình', 'Quang Binh', 'quang binh', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quảng Trị', 'Quang Tri', 'quang tri', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Thừa Thiên Huế', 'Thua Thien Hue', 'thua thien hue', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quảng Nam', 'Quang Nam', 'quang nam', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quảng Ngãi', 'Quang Ngai', 'quang ngai', 'PRO',
    (SELECT id FROM locations WHERE name_normalized = 'viet nam'));

-- ============================================================
-- LEVEL 2: Districts (parent = HCM đặc biệt)
-- ============================================================
INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Thành phố Thủ Đức', 'Thu Duc City', 'thanh pho thu duc', 'CTY',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

-- ============================================================
-- LEVEL 2: Districts (parent = Hà Nội)
-- ============================================================
INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Tây Hồ', 'Tay Ho District', 'quan tay ho', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Hà Đông', 'Ha Dong District', 'quan ha dong', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Cầu Giấy', 'Cau Giay District', 'quan cau giay', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Long Biên', 'Long Bien District', 'quan long bien', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Hai Bà Trưng', 'Hai Ba Trung District', 'quan hai ba trung', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Hoàng Mai', 'Hoang Mai District', 'quan hoang mai', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Thanh Xuân', 'Thanh Xuan District', 'quan thanh xuan', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Đống Đa', 'Dong Da District', 'quan dong da', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Ba Đình', 'Ba Dinh District', 'quan ba dinh', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Hoàn Kiếm', 'Hoan Kiem District', 'quan hoan kiem', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

-- ============================================================
-- LEVEL 2: Districts (parent = Hồ Chí Minh)
-- ============================================================
INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 1', 'District 1', 'quan 1', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 2', 'District 2', 'quan 2', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 3', 'District 3', 'quan 3', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 4', 'District 4', 'quan 4', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 5', 'District 5', 'quan 5', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 6', 'District 6', 'quan 6', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 7', 'District 7', 'quan 7', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 8', 'District 8', 'quan 8', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 9', 'District 9', 'quan 9', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 10', 'District 10', 'quan 10', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 11', 'District 11', 'quan 11', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận 12', 'District 12', 'quan 12', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Bình Tân', 'Binh Tan District', 'quan binh tan', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Bình Thạnh', 'Binh Thanh District', 'quan binh thanh', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Gò Vấp', 'Go Vap District', 'quan go vap', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Tân Bình', 'Tan Binh District', 'quan tan binh', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Quận Tân Phú', 'Tan Phu District', 'quan tan phu', 'DIS',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

-- ============================================================
-- LEVEL 3: Wards (parent = Quận Bình Tân)
-- ============================================================
INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường An Lạc', 'An Lac Ward', 'phuong an lac', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường An Lạc A', 'An Lac A Ward', 'phuong an lac a', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường Bình Hưng Hòa', 'Binh Hung Hoa Ward', 'phuong binh hung hoa', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường Bình Hưng Hòa A', 'Binh Hung Hoa A Ward', 'phuong binh hung hoa a', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường Bình Hưng Hòa B', 'Binh Hung Hoa B Ward', 'phuong binh hung hoa b', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường Bình Trị Đông', 'Binh Tri Dong Ward', 'phuong binh tri dong', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường Bình Trị Đông A', 'Binh Tri Dong A Ward', 'phuong binh tri dong a', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường Bình Trị Đông B', 'Binh Tri Dong B Ward', 'phuong binh tri dong b', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường Tân Tạo', 'Tan Tao Ward', 'phuong tan tao', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Phường Tân Tạo A', 'Tan Tao A Ward', 'phuong tan tao a', 'WAR',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh tan'));

-- ============================================================
-- LEVEL 3: Streets
-- ============================================================
INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Đường Lạc Long Quân', 'Lac Long Quan Street', 'duong lac long quan', 'STR',
    (SELECT id FROM locations WHERE name_normalized = 'quan tay ho'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Đường Võ Chí Công', 'Vo Chi Cong Street', 'duong vo chi cong', 'STR',
    (SELECT id FROM locations WHERE name_normalized = 'ha noi'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Đường Mai Chí Thọ', 'Mai Chi Tho Street', 'duong mai chi tho', 'STR',
    (SELECT id FROM locations WHERE name_normalized = 'ho chi minh'));

-- ============================================================
-- LEVEL 4: Houses / Buildings / Malls
-- ============================================================
INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Lotte Mall Tây Hồ', 'Lotte Mall Tay Ho', 'lotte mall tay ho', 'HOU',
    (SELECT id FROM locations WHERE name_normalized = 'duong lac long quan'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('AEON MALL Hà Đông', 'AEON Mall Ha Dong', 'aeon mall ha dong', 'HOU',
    (SELECT id FROM locations WHERE name_normalized = 'quan ha dong'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('AEON MALL Long Biên', 'AEON Mall Long Bien', 'aeon mall long bien', 'HOU',
    (SELECT id FROM locations WHERE name_normalized = 'quan long bien'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('NOWZONE Fashion Mall', 'NOWZONE Fashion Mall', 'nowzone fashion mall', 'HOU',
    (SELECT id FROM locations WHERE name_normalized = 'quan 1'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Trung tâm thương mại Thiso Mall', 'Thiso Mall Sala', 'trung tam thuong mai thiso mall', 'HOU',
    (SELECT id FROM locations WHERE name_normalized = 'duong mai chi tho'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Tòa nhà The Landmark 81', 'The Landmark 81 Building', 'toa nha the landmark 81', 'HOU',
    (SELECT id FROM locations WHERE name_normalized = 'quan binh thanh'));

INSERT INTO locations (name_vn, name_en, name_normalized, level, parent_id)
VALUES ('Trung tâm thương mại Aeon Bình Tân', 'Aeon Binh Tan', 'trung tam thuong mai aeon binh tan', 'HOU',
    (SELECT id FROM locations WHERE name_normalized = 'phuong an lac'));