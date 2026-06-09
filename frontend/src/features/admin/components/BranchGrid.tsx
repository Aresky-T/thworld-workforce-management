import Pagination from '@/components/common/Pagination';
import type { BranchResponse } from '@/types/common.types';
import { Edit2, Trash2 } from 'lucide-react';
import React from 'react';

type BranchGridProps = {
  isLoading: boolean;
  data: BranchResponse[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  setSize: React.Dispatch<React.SetStateAction<number>>;
  onEdit: (branch: BranchResponse) => void;
  onDelete: (branch: BranchResponse) => void;
};

const BranchGrid: React.FC<BranchGridProps> = ({
  isLoading,
  data,
  page,
  size,
  totalElements,
  totalPages,
  setSize,
  setPage,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="glass-panel">
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>STT</th>
              <th>Mã (Code)</th>
              <th>Tên chi nhánh</th>
              <th>Cấp chi nhánh</th>
              <th>Địa bàn (Location)</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td
                  colSpan={6}
                  style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                >
                  Đang tải danh sách chi nhánh...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="empty-state"
                  style={{ textAlign: 'center', padding: '2rem' }}
                >
                  Không có chi nhánh nào phù hợp.
                </td>
              </tr>
            ) : (
              data.map((b: any, index: number) => {
                const isActive = b.status === 'A';
                return (
                  <tr key={b.id}>
                    <td>{page * size + index + 1}</td>
                    <td>
                      <code>{b.code}</code>
                    </td>
                    <td>
                      <strong>{b.name}</strong>
                    </td>
                    <td>
                      {b.level === 'HQT'
                        ? 'Trụ sở chính'
                        : b.level === 'REG'
                          ? 'Khu vực'
                          : b.level === 'BRA'
                            ? 'Chi nhánh'
                            : 'Phòng ban'}
                    </td>
                    <td>{b.locationName || <span className="text-muted">-</span>}</td>
                    <td>
                      <span className={`badge ${isActive ? 'badge-success' : 'badge-secondary'}`}>
                        {isActive ? 'Hoạt động' : 'Tạm dừng'}
                      </span>
                    </td>
                    <td>
                      <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => onEdit(b)}
                          className="btn btn-outline btn-sm"
                          title="Sửa & cấu hình ca/khu vực"
                        >
                          <Edit2 size={12} /> Sửa
                        </button>
                        <button
                          onClick={() => onDelete(b)}
                          className="btn btn-danger btn-sm"
                          title="Xóa chi nhánh"
                        >
                          <Trash2 size={12} /> Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalElements > 0 && (
        <Pagination
          page={page}
          size={size}
          setPage={setPage}
          setSize={setSize}
          totalPages={totalPages}
          totalElements={totalElements}
        />
      )}
    </div>
  );
};

export default BranchGrid;
