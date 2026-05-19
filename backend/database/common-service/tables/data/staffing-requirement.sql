-- Active: 1774525260748@@127.0.0.1@5432@thworld-scheduling-db@public
CREATE TABLE IF NOT EXISTS staffing_requirements (
    id UUID NOT NULL DEFAULT gen_random_uuid (),
    zone_id UUID NOT NULL, -- FK → zones (cross-service ref)
    shift_id UUID NOT NULL, -- FK → shifts (cross-service ref)
    day_type VARCHAR(50) NOT NULL, -- WEEKDAY, WEEKEND, HOLIDAY
    min_staff_count INT NOT NULL, -- Số nhân sự tối thiểu
    priority INT NOT NULL, -- Mức ưu tiên zone (1 = cao nhất)
    effect_date DATE NOT NULL,
    expiry_date DATE, -- NULL = vô thời hạn
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) NOT NULL,
    modified_at TIMESTAMP WITHOUT TIME ZONE,
    modified_by VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT uk_staffing_req UNIQUE (
        zone_id,
        shift_id,
        day_type,
        effect_date
    )
);
-- Staffing Requirements Data
-- Day Types: WEEKDAY, WEEKEND
-- Priority: 1 (High), 2 (Medium), 3 (Low)

-- 1. ZONE_RECEPTION (Lễ tân)
INSERT INTO staffing_requirements (zone_id, shift_id, day_type, min_staff_count, priority, effect_date, created_by) VALUES 
('da1502d2-25a8-40ad-9468-471de246b7d5', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKDAY', 2, 1, '2026-04-20', 'superadmin'),
('da1502d2-25a8-40ad-9468-471de246b7d5', '89dbf827-ca7d-4178-86a1-3707039fb102', 'WEEKDAY', 2, 1, '2026-04-20', 'superadmin'),
('da1502d2-25a8-40ad-9468-471de246b7d5', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKEND', 3, 1, '2026-04-20', 'superadmin');

-- 2. ZONE_SOFTPLAY (Khu vận động)
INSERT INTO staffing_requirements (zone_id, shift_id, day_type, min_staff_count, priority, effect_date, created_by) VALUES 
('171f47e6-5c81-4459-8c49-f7f768a00889', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKDAY', 3, 1, '2026-04-20', 'superadmin'),
('171f47e6-5c81-4459-8c49-f7f768a00889', '89dbf827-ca7d-4178-86a1-3707039fb102', 'WEEKDAY', 3, 1, '2026-04-20', 'superadmin'),
('171f47e6-5c81-4459-8c49-f7f768a00889', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKEND', 5, 1, '2026-04-20', 'superadmin');

-- 3. ZONE_FNB (Khu ẩm thực)
INSERT INTO staffing_requirements (zone_id, shift_id, day_type, min_staff_count, priority, effect_date, created_by) VALUES 
('07acb89a-f3f0-4a6a-9c92-ff6085b3d3b8', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKDAY', 2, 2, '2026-04-20', 'superadmin'),
('07acb89a-f3f0-4a6a-9c92-ff6085b3d3b8', '89dbf827-ca7d-4178-86a1-3707039fb102', 'WEEKDAY', 2, 2, '2026-04-20', 'superadmin'),
('07acb89a-f3f0-4a6a-9c92-ff6085b3d3b8', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKEND', 4, 2, '2026-04-20', 'superadmin');

-- 4. ZONE_ARCADE (Khu máy game)
INSERT INTO staffing_requirements (zone_id, shift_id, day_type, min_staff_count, priority, effect_date, created_by) VALUES 
('801f0ad5-0149-439b-908f-8eac0935105e', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKDAY', 1, 2, '2026-04-20', 'superadmin'),
('801f0ad5-0149-439b-908f-8eac0935105e', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKEND', 2, 2, '2026-04-20', 'superadmin');

-- 5. ZONE_ROLEPLAY (Khu nhập vai)
INSERT INTO staffing_requirements (zone_id, shift_id, day_type, min_staff_count, priority, effect_date, created_by) VALUES 
('a2f5e8cd-df5f-4532-a30f-ad1fbef4e3d5', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKDAY', 2, 2, '2026-04-20', 'superadmin'),
('a2f5e8cd-df5f-4532-a30f-ad1fbef4e3d5', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKEND', 4, 2, '2026-04-20', 'superadmin');

-- 6. ZONE_BOH_KITCHEN (Khu bếp nội bộ)
INSERT INTO staffing_requirements (zone_id, shift_id, day_type, min_staff_count, priority, effect_date, created_by) VALUES 
('a14d2869-8f81-40e2-886c-555bbbf7f2cb', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKDAY', 1, 3, '2026-04-20', 'superadmin'),
('a14d2869-8f81-40e2-886c-555bbbf7f2cb', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKEND', 2, 3, '2026-04-20', 'superadmin');

-- 7. ZONE_BOH_TECHNICAL (Kỹ thuật)
INSERT INTO staffing_requirements (zone_id, shift_id, day_type, min_staff_count, priority, effect_date, created_by) VALUES 
('70af6718-bbb4-42cb-8d31-3099ad301696', 'e528621e-93cd-48d7-9b43-a7af7f4076cd', 'WEEKDAY', 1, 3, '2026-04-20', 'superadmin');
