import { Plus } from 'lucide-react';
import React, { type PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
type AdminLayoutProps = {
  /** Tiêu đề trang */
  title?: React.ReactNode;
  /** Callback khi click nút thêm mới (nếu có) */
  onAdd?: () => void;
  /** Label nút thêm mới (mặc định lấy i18n hoặc "Thêm mới") */
  addLabel?: string;
  /** Icon tuỳ chỉnh cho nút thêm mới */
  addIcon?: React.ReactNode;
  /** Các nút action phụ bên cạnh nút Thêm mới (Export, Import, Refresh...) */
  extraHeaderActions?: React.ReactNode;
  /** Khu vực Filter/Tìm kiếm */
  filter?: React.ReactNode;
  /** Slot chứa các Modal (Create, Edit, Delete Confirm...) */
  modal?: React.ReactNode;
  /** Tuỳ biến class bọc ngoài (mặc định 'tab-pane active') */
  className?: string;
  style?: React.CSSProperties;
};

const AdminLayout: React.FC<PropsWithChildren<AdminLayoutProps>> = ({
  title,
  onAdd,
  addLabel,
  addIcon = <Plus size={16} />,
  extraHeaderActions,
  filter,
  children,
  modal,
  className,
  style,
}) => {
  const { t } = useTranslation();
  return (
    <div className={`tab-pane active ${className}`} style={style}>
      {/* 1. Header Bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <div>
          {typeof title === 'string' ? (
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{title}</h3>
          ) : (
            title
          )}
        </div>
        <div className="d-flex align-items-center gap-2">
          {extraHeaderActions}
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="btn btn-primary btn-sm d-flex align-items-center gap-2"
            >
              {addIcon}
              <span>{addLabel || t('admin.staff.addNew', 'Thêm mới')}</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Filter Section */}
      {filter && <div className="admin-filter-section mb-3">{filter}</div>}

      {/* 3. Main Body (DataGrid / Content) */}
      <div className="admin-body-section">{children}</div>

      {/* 4. Modal Slot */}
      {modal}
    </div>
  );
};

export default AdminLayout;
