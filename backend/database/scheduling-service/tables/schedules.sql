-- Schedules table (Bảng lịch làm việc - mỗi bản ghi = 1 tuần lập lịch cho 1 branch)
DROP TABLE IF EXISTS schedules CASCADE;
CREATE TABLE IF NOT EXISTS schedules
(
    id                 UUID                        NOT NULL,
    branch_id          UUID                        NOT NULL, -- FK → branch
    schedule_name      VARCHAR(255)                NOT NULL, -- VD: "Lịch tuần 15/2026 - TH World HN"
    week_start         DATE                        NOT NULL, -- Ngày thứ Hai của tuần
    week_end           DATE                        NOT NULL, -- Ngày Chủ Nhật của tuần
    -- Điểm chất lượng
    hard_score         INTEGER                              DEFAULT 0, -- Điểm ràng buộc cứng (0 = không vi phạm)
    medium_score       INTEGER                              DEFAULT 0, -- Điểm ràng buộc trung bình (0 = không vi phạm)
    soft_score         INTEGER                              DEFAULT 0, -- Điểm ràng buộc mềm (càng cao càng tốt)
    -- Metadata thuật toán
    algorithm_used     VARCHAR(100), -- GENETIC, CONSTRAINT_PROGRAMMING, HEURISTIC
    generation_time_ms BIGINT, -- Thời gian chạy thuật toán (ms)
    notes              TEXT,
    version            INTEGER                     NOT NULL DEFAULT 1, -- Phiên bản (hỗ trợ tạo nhiều bản draft)
    status             VARCHAR(50)                 NOT NULL,
    published_at       TIMESTAMP WITHOUT TIME ZONE,
    published_by       VARCHAR(255),
    created_at         TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by         VARCHAR(255)                NOT NULL,
    modified_at        TIMESTAMP WITHOUT TIME ZONE,
    modified_by        VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_schedule UNIQUE (branch_id, week_start, version)
);

CREATE INDEX idx_schedule_branch ON schedules (branch_id);
CREATE INDEX idx_schedule_week ON schedules (week_start);
CREATE INDEX idx_schedule_publish_status ON schedules (status);
