import showConfirm from '@/components/common/ConfirmModal';
import type { ZoneResponse } from '@/types/common.types';
import React from 'react';

type BranchZoneGridProps = {
  isLoading: boolean;
  data: ZoneResponse[];
  deleteButtonDisabled: boolean;
  onEdit: (selectedZone: ZoneResponse) => void;
  onDelete: (zoneId: string) => void;
};

const BranchZoneGrid: React.FC<BranchZoneGridProps> = ({
  isLoading,
  data,
  deleteButtonDisabled,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="table-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
      <table className="data-table">
        <thead>
          <tr>
            <th>Mã vùng</th>
            <th>Tên khu vực</th>
            <th>Sức chứa tối đa</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={5} className="text-center text-muted py-3">
                Đang tải danh sách khu vực...
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={5} className="text-center text-muted py-3">
                Chưa cấu hình khu vực nào.
              </td>
            </tr>
          ) : (
            data.map((zone) => (
              <tr key={zone.id}>
                <td>
                  <code>{zone.code}</code>
                </td>
                <td>
                  <strong>{zone.name}</strong>
                </td>
                <td>{zone.capacity} nhân sự</td>
                <td>
                  <span
                    className={`badge ${zone.status === 'A' ? 'badge-success' : 'badge-secondary'}`}
                  >
                    {zone.status === 'A' ? 'Hoạt động' : 'Ngừng hoạt động'}
                  </span>
                </td>
                <td>
                  <div className="cell-actions" style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      type="button"
                      onClick={() => onEdit(zone)}
                      className="btn btn-outline btn-sm"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const confirm = await showConfirm('Xóa khu vực này?', {
                          title: 'Xóa khu vực',
                          confirmText: 'Xác nhận xóa',
                          cancelText: 'Quay lại',
                          type: 'danger',
                        });
                        if (confirm) onDelete(zone.id);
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

export default BranchZoneGrid;
