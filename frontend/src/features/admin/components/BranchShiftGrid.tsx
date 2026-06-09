import showConfirm from '@/components/common/ConfirmModal';
import type { ShiftResponse } from '@/types/common.types';
import React from 'react';

type BranchShiftGridProps = {
  isLoading: boolean;
  data: ShiftResponse[];
  deleteButtonDisabled: boolean;
  onEdit: (selectedShift: ShiftResponse) => void;
  onDelete: (shiftId: string) => void;
};

const BranchShiftGrid: React.FC<BranchShiftGridProps> = ({
  isLoading,
  data,
  onEdit,
  deleteButtonDisabled,
  onDelete,
}) => {
  const renderShiftType = (type: string) => {
    switch (type) {
      case 'MORNING':
        return <span className="badge badge-outline">Ca sáng (Morning)</span>;
      case 'AFTERNOON':
        return <span className="badge badge-outline">Ca chiều (Afternoon)</span>;
      case 'NIGHT':
        return <span className="badge badge-outline">Ca đêm (Night)</span>;
      default:
        return <span className="badge badge-outline">{type}</span>;
    }
  };

  return (
    <div className="table-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
      <table className="data-table">
        <thead>
          <tr>
            <th>Mã ca</th>
            <th>Tên ca trực</th>
            <th>Thời gian</th>
            <th>Số giờ</th>
            <th>Loại ca</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={7} className="text-center text-muted py-3">
                Đang tải danh sách ca trực...
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={7} className="text-center text-muted py-3">
                Chưa cấu hình ca trực nào.
              </td>
            </tr>
          ) : (
            data.map((shift: any) => (
              <tr key={shift.id}>
                <td>
                  <code>{shift.code}</code>
                </td>
                <td>
                  <span
                    className="badge text-white"
                    style={{
                      background: shift.colorCode || '#3b82f6',
                      borderRadius: '4px',
                    }}
                  >
                    {shift.name}
                  </span>
                </td>
                <td>
                  <small>
                    {shift.startTime?.slice(0, 5)} - {shift.endTime?.slice(0, 5)}
                  </small>
                </td>
                <td>{shift.durationHours}h</td>
                <td>
                  <small>{renderShiftType(shift.shiftType || '')}</small>
                </td>
                <td>
                  <span
                    className={`badge ${shift.status === 'A' ? 'badge-success' : 'badge-secondary'}`}
                  >
                    {shift.status === 'A' ? 'Hoạt động' : 'Ngừng hoạt động'}
                  </span>
                </td>
                <td>
                  <div className="cell-actions" style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      type="button"
                      onClick={() => onEdit(shift)}
                      className="btn btn-outline btn-sm"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const confirm = await showConfirm('Xóa ca trực này?', {
                          title: 'Xóa ca trực',
                          confirmText: 'Xác nhận xóa',
                          cancelText: 'Quay lại',
                          type: 'danger',
                        });
                        if (confirm) onDelete(shift.id);
                      }}
                      className="btn btn-danger btn-sm"
                      disabled={deleteButtonDisabled}
                    >
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default BranchShiftGrid;
