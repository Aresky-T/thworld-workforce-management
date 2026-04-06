-- Staffing Forecast table (Bảng dự báo lưu lượng khách hàng)
DROP TABLE IF EXISTS traffic_forecasts;
CREATE TABLE IF NOT EXISTS traffic_forecasts (
    id            UUID         NOT NULL DEFAULT gen_random_uuid(),
    branch_id     UUID NOT NULL, -- FK → branches (cross-service ref)
    forecast_date DATE NOT NULL,
    day_type      VARCHAR(50) NOT NULL, -- WEEKDAY, WEEKEND, HOLIDAY
    expected_visitors INT NOT NULL, -- Số khách dự kiến
    traffic_level   VARCHAR(50) NOT NULL, -- LOW, MEDIUM, HIGH, PEAK
    staffing_multiplier DECIMAL(5,2) NOT NULL DEFAULT 1.0, -- Hệ số nhân định biên (VD: 1.5 = +50%)
    source            VARCHAR(50) NOT NULL, -- MANUAL, HISTORICAL_DATA, TICKETING_SYSTEM
    notes             TEXT,
    created_at    TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    VARCHAR(50)        NOT NULL DEFAULT 'admin',
    modified_at   TIMESTAMP WITHOUT TIME ZONE,
    modified_by   VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT uk_traffic_forecasts UNIQUE (branch_id, forecast_date)
);

CREATE INDEX idx_staffing_forecasts_branch ON traffic_forecasts (branch_id);
CREATE INDEX idx_staffing_forecasts_date ON traffic_forecasts (forecast_date);
