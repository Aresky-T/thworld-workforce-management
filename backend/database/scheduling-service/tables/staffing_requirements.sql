-- Staffing Requirements table (Bảng yêu cầu định biên nhân sự tối thiểu cho zone theo ca)
DROP TABLE IF EXISTS staffing_requirements;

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
    created_by VARCHAR(50) NOT NULL DEFAULT 'admin',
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

CREATE INDEX idx_staffing_req_zone ON staffing_requirements (zone_id);

CREATE INDEX idx_staffing_req_shift ON staffing_requirements (shift_id);