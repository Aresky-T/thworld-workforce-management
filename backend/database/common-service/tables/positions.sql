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

-- Insert data
INSERT INTO public.positions (code, name, description, created_by) VALUES ('OM', 'Quản lý vận hành vùng', 'Phụ trách vận hành nhiều cụm khu vực (Area Managers)', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('AM', 'Quản lý khu vực', 'Phụ trách quản lý nhiều cửa hàng (Store Managers)', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('SM', 'Quản lý cửa hàng', 'Chịu trách nhiệm toàn bộ hoạt động tại một cửa hàng', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('SL', 'Trưởng ca', 'Điều hành nhân sự và hoạt động trong một ca làm việc', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('CSR', 'Nhân viên bán hàng & CSKH', 'Tư vấn bán hàng và hỗ trợ khách hàng tại điểm', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('CASHIER', 'Nhân viên thu ngân', 'Thực hiện thanh toán và quản lý dòng tiền tại quầy', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('PARTY_HOST', 'Nhân viên tổ chức sự kiện', 'Tổ chức sinh nhật và các hoạt động hoạt náo cho trẻ em', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('TECH', 'Kỹ thuật viên', 'Bảo trì thiết bị vui chơi', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('CLEANER', 'Nhân viên vệ sinh', 'Đảm bảo vệ sinh khu vực vui chơi và các phòng chức năng', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('HEAD_CHEF', 'Bếp trưởng', 'Quản lý khu vực bếp, lên thực đơn và kiểm soát chất lượng món ăn', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('KITCHEN_STAFF', 'Nhân viên phụ bếp', 'Hỗ trợ chế biến món ăn và chuẩn bị nguyên liệu', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('QA', 'Giám sát chất lượng', 'Kiểm tra và đảm bảo các tiêu chuẩn an toàn, vệ sinh và dịch vụ', 'superadmin');
INSERT INTO public.positions (code, name, description, created_by) VALUES ('CEO', 'Giám đốc điều hành', 'Lãnh đạo cao nhất điều hành toàn bộ chiến lược và hoạt động của chuỗi', 'superadmin');
