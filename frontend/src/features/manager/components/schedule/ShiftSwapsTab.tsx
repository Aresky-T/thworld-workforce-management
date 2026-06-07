import React, { useState } from 'react';
import { showConfirm } from '@/components/common/ConfirmModal';
import type {
  WeekNavigation,
  ScheduleDataState,
  ShiftSwapResponse,
} from '../../types/schedule.types';
import { useShiftSwaps } from '../../hooks/schedule/useShiftSwaps';
import { SHIFT_SWAP_STATUS_OPTIONS } from '../../constants/schedule.constants';
import { formatDateVi } from '@/utils/dateHelper';
import type { ShiftSwapStatus } from '@/types/enumerate.types';
// import { Check, CircleX } from 'lucide-react';
import ShiftSwapDetailModal from './ShiftSwapDetailModal';

interface ShiftSwapsTabProps {
  schedule: ScheduleDataState;
  week: WeekNavigation;
}

export const ShiftSwapsTab: React.FC<ShiftSwapsTabProps> = ({ schedule, week }) => {
  const [statusFilter, setStatusFilter] = useState<string | null>('');
  const [selectedRequest, setSelectedRequest] = useState<ShiftSwapResponse | null>(null);

  const { shiftSwaps, isSwapsLoading, approveSwap, rejectSwap } = useShiftSwaps(
    week.startStr,
    week.endStr,
    statusFilter || '',
    true
  );

  const allowedStatuses: ShiftSwapStatus[] = [
    'ACCEPTED',
    'APPROVED',
    'REJECTED',
    'COMPLETED',
    // 'CANCELLED', // không hiển thị các request đã hủy ở đây
  ];
  const filteredShiftSwaps = shiftSwaps.filter(
    (req) => req.status != null && allowedStatuses.includes(req.status)
  );

  const handleApprove = async (req: ShiftSwapResponse) => {
    const conf = await showConfirm(
      `Phê duyệt yêu cầu ${
        req.swapType === 'SWAP' ? 'đổi ca' : 'nhường ca'
      } của ${req.requesterName}?`,
      {
        title: 'Phê duyệt đổi ca',
        confirmText: 'Phê duyệt',
        type: 'info',
      }
    );
    if (conf)
      approveSwap(req.id, {
        onSuccess: () => {
          setSelectedRequest(null);
        },
      });
  };

  const handleReject = async (req: ShiftSwapResponse) => {
    const conf = await showConfirm(
      `Từ chối yêu cầu ${
        req.swapType === 'SWAP' ? 'đổi ca' : 'nhường ca'
      } của ${req.requesterName}?`,
      {
        title: 'Từ chối đổi ca',
        confirmText: 'Từ chối',
        type: 'danger',
      }
    );
    if (conf)
      rejectSwap(req.id, {
        onSuccess: () => {
          setSelectedRequest(null);
        },
      });
  };

  return (
    <>
      <div id="gridByShiftSwap" className="sub-tab-pane active">
        {/* Status filter dropdown */}
        <div
          className="mb-3 d-flex align-items-center gap-2"
          style={{
            background: 'rgba(255, 255, 255, 0.65)',
            padding: '10px 16px',
            borderRadius: '12px',
            border: '1px solid rgba(226, 232, 240, 0.8)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <span className="fw-bold text-sm text-primary">Lọc trạng thái:</span>
          <select
            id="shiftSwapStatusFilter"
            value={statusFilter || ''}
            onChange={(e) => setStatusFilter(e.target.value)}
            // className="form-select form-select-sm"
            style={{ width: '220px', borderRadius: '8px', background: 'none' }}
          >
            <option value="">Tất cả trạng thái</option>
            {SHIFT_SWAP_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                <span>{opt.label}</span>
              </option>
            ))}
          </select>
        </div>

        {isSwapsLoading ? (
          <div className="text-center py-5 text-muted">Đang tải danh sách đổi/nhường ca...</div>
        ) : (
          <div className="table-container" style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Người yêu cầu</th>
                  <th>Loại</th>
                  <th>Ca gốc</th>
                  <th>Đối tác</th>
                  <th>Ca đổi/nhường</th>
                  <th>Lý do</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredShiftSwaps.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty-state text-center py-4">
                      Không có yêu cầu đổi hoặc nhường ca nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredShiftSwaps.map((item) => {
                    // const isPendingManager =
                    //   item.managerApprovedStatus === 'N' ||
                    //   (item.swapType === 'SWAP' && item.status === 'ACCEPTED') ||
                    //   (item.swapType === 'GIVE' && item.status === 'OPEN');

                    const reqShift = schedule.getShiftDetails(item.requesterShiftId);
                    const reqZone = schedule.getZoneDetails(item.requesterZoneId);
                    const reqDateStr = item.requesterWorkDate
                      ? new Date(item.requesterWorkDate).toLocaleDateString('vi-VN')
                      : '';

                    const tarShift = schedule.getShiftDetails(
                      item.targetShiftId || item.desiredShiftId
                    );
                    const tarZone = schedule.getZoneDetails(
                      item.targetZoneId || item.requesterZoneId
                    );
                    const tarDateStr = item.desiredWorkDate
                      ? formatDateVi(String(item.targetWorkDate))
                      : item.targetWorkDate
                        ? formatDateVi(String(item.targetWorkDate))
                        : '';

                    // Status displays
                    let statusBadge = 'badge-outline';
                    let statusText = '';
                    switch (item.status) {
                      case 'OPEN': {
                        statusText = 'Đang mở (Đợi đối tác)';
                        break;
                      }
                      case 'ACCEPTED': {
                        statusText = 'Đã chấp nhận (Đợi quản lý duyệt)';
                        break;
                      }
                      case 'APPROVED': {
                        statusBadge = 'badge-success';
                        statusText = 'Đã duyệt';
                        break;
                      }
                      case 'REJECTED': {
                        statusBadge = 'badge-error';
                        statusText = 'Từ chối';
                        break;
                      }
                      case 'CANCELLED': {
                        statusBadge = 'badge-error';
                        statusText = 'Đã hủy bỏ';
                        break;
                      }
                      case null:
                        statusBadge = '';
                        break;
                      default:
                        break;
                    }

                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.requesterName}</strong>
                          <div className="text-muted text-xs">{item.requesterCode || ''}</div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              item.swapType === 'SWAP' ? 'badge-warning' : 'badge-outline'
                            }`}
                          >
                            {item.swapType === 'SWAP' ? 'Đổi ca' : 'Nhường ca'}
                          </span>
                        </td>
                        <td>
                          <div>
                            <strong>
                              {reqShift ? reqShift.name : `Ca ID: ${item.requesterShiftId}`}
                            </strong>
                          </div>
                          <div className="text-muted text-xs">{reqDateStr}</div>
                          <div className="text-muted text-xs">
                            📍 {reqZone ? reqZone.name : 'Chung'}
                          </div>
                        </td>
                        <td>
                          {item.swapType === 'SWAP' ? (
                            <div>
                              <strong>{item.targetStaffName}</strong>
                              <div className="text-muted text-xs">{item.targetStaffCode}</div>
                            </div>
                          ) : (
                            <span className="text-muted text-xs">Nhường tự do</span>
                          )}
                        </td>
                        <td>
                          {item.swapType === 'SWAP' ? (
                            <div>
                              <div>
                                <strong>
                                  {tarShift ? tarShift.name : `Ca ID: ${item.targetShiftId}`}
                                </strong>
                              </div>
                              <div className="text-muted text-xs">{tarDateStr}</div>
                              <div className="text-muted text-xs">
                                📍 {tarZone ? tarZone.name : 'Chung'}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div>
                                <strong>
                                  {tarShift ? tarShift.name : `Ca ID: ${item.desiredShiftId}`}
                                </strong>
                              </div>
                              <div className="text-muted text-xs">{tarDateStr}</div>
                            </div>
                          )}
                        </td>
                        <td>{item.reason || '-'}</td>
                        <td>
                          <span className={`badge ${statusBadge}`}>{statusText}</span>
                        </td>
                        <td>
                          <div className="cell-actions">
                            <button
                              className="btn btn-outline btn-sm text-nowrap"
                              onClick={() => setSelectedRequest(item)}
                            >
                              Chi tiết
                            </button>
                          </div>
                        </td>
                        {/* <td>
                        {isPendingManager && (
                          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                            <button onClick={handleApprove} className="btn btn-success btn-sm">
                              <Check size={14} /> Duyệt
                            </button>
                            <button onClick={handleReject} className="btn btn-danger btn-sm">
                              <CircleX size={14} />
                              Từ chối
                            </button>
                          </div>
                        )}
                      </td> */}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <ShiftSwapDetailModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </>
  );
};

export default ShiftSwapsTab;
