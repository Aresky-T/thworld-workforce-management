-- Staff contracts table (Bảng hợp đồng lao động của nhân viên)
DROP TABLE IF EXISTS staff_contracts CASCADE;
CREATE TABLE IF NOT EXISTS staff_contracts
(
    id                 UUID                        NOT NULL DEFAULT gen_random_uuid(),
    staff_id           UUID                        NOT NULL,
    contract_number    VARCHAR(255)                NOT NULL, -- Số hợp đồng
    contract_type      VARCHAR(50)                 NOT NULL, -- FULL_TIME, PART_TIME, PROBATION, SEASONAL, v.v.
    effective_from     DATE                        NOT NULL, -- Ngày bắt đầu hợp đồng
    effective_to       DATE                        NOT NULL, -- Ngày kết thúc hợp đồng
    max_hours_per_week DECIMAL(5, 2)               NOT NULL DEFAULT 40, -- Số giờ làm việc tối đa mỗi tuần
    min_hours_per_week DECIMAL(5, 2)               NOT NULL DEFAULT 0, -- Số giờ làm việc tối thiểu mỗi tuần
    status             VARCHAR(50)                 NOT NULL, -- Trạng thái hợp đồng
    created_at         TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by         VARCHAR(50)                 NOT NULL DEFAULT 'admin',
    modified_at        TIMESTAMP WITHOUT TIME ZONE,
    modified_by        VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT uk_staff_contracts_on_staff_id_and_contract_number UNIQUE (staff_id, contract_number),
    CONSTRAINT fk_staff_contracts_on_staff_id
        FOREIGN KEY (staff_id) REFERENCES staffs (id) ON DELETE CASCADE
);

CREATE INDEX idx_staff_contracts_on_staff_id ON staff_contracts (staff_id);
