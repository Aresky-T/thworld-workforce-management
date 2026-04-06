-- System Variables Table (Lưu các biến cấu hình hệ thống)
DROP TABLE IF EXISTS sysvars;
CREATE TABLE sysvars
(
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    var_name        VARCHAR(255) UNIQUE NOT NULL,
    var_value       VARCHAR(2000)       NOT NULL, -- Recommended for structured metrics (Staffing/Flux)
    var_description VARCHAR(300)
);