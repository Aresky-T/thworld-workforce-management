import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '@/apis';
import { showConfirm } from '@/components/common/ConfirmModal';
import { formatDateVi, formatYMD } from '@/utils/dateHelper';
import type { ScheduleDataState, WeekNavigation } from '../../types/schedule.types';
import SegmentedControl from '@/components/common/SegmentedControl';
import LeaveRequestDetailModal from './LeaveRequestDetailModal';

interface LeaveRequestsTabProps {
  week: WeekNavigation;
  schedule: ScheduleDataState;
  leaveRequests: any[];
  isLeaveLoading: boolean;
  approveLeave: (id: string) => void;
  rejectLeave: (id: string) => void;
}

export const LeaveRequestsTab: React.FC<LeaveRequestsTabProps> = ({
  week,
  schedule,
  leaveRequests,
  isLeaveLoading,
  approveLeave,
  rejectLeave,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const leaveId = searchParams.get('leave');

  const [viewMode, setViewMode] = useState<string>(leaveId ? 'table' : 'grid');
  const [selectedLeave, setSelectedLeave] = useState<any>(null);

  useEffect(() => {
    if (leaveId) {
      api.schedule.getLeaveRequestById(leaveId)
        .then((res) => {
          const lr = res.data?.data;
          if (lr) {
            setSelectedLeave(lr);

            const dateStr = lr.leaveKind === 'DAILY' ? lr.startDate : lr.shiftDate;
            if (dateStr) {
              const [y, m, d] = dateStr.split('-').map(Number);
              const targetDate = new Date(y, m - 1, d);
              const day = targetDate.getDay();
              const diff = targetDate.getDate() - day + (day === 0 ? -6 : 1);
              const monday = new Date(targetDate);
              monday.setDate(diff);
              monday.setHours(0, 0, 0, 0);

              if (week.weekStart.getTime() !== monday.getTime()) {
                week.setWeekStart(monday);
              }
            }
          }
        })
        .catch((err) => {
          console.error('Lỗi khi tải thông tin đơn nghỉ phép:', err);
        });
    }
  }, [leaveId, week]);

  if (isLeaveLoading) {
    return <div className="text-center py-5 text-muted">Đang tải danh sách đơn nghỉ phép...</div>;
  }

  // Helper to translate leave type
  const getLeaveTypeLabel = (type: string) => {
    if (type === 'ANNUAL_LEAVE') return 'Nghỉ phép năm';
    if (type === 'SICK_LEAVE') return 'Nghỉ ốm';
    if (type === 'PERSONAL') return 'Việc riêng';
    if (type === 'UNPAID') return 'Nghỉ không lương';
    if (type === 'MATERNITY') return 'Thai sản';
    if (type === 'SHIFT_LEAVE') return 'Nghỉ ca';
    return type;
  };

  return (
    <div id="gridByLeave" className="sub-tab-pane active">
      {/* Controls Bar for View Mode */}
      <div
        className="leave-controls-bar mb-3 d-flex justify-content-between align-items-center"
        style={{
          background: 'rgba(255, 255, 255, 0.65)',
          padding: '10px 16px',
          borderRadius: '12px',
          border: '1px solid rgba(226, 232, 240, 0.8)',
          backdropFilter: 'blur(8px)',
          marginBottom: '1.5rem',
        }}
      >
        <div className="view-selector-wrapper d-flex align-items-center gap-3">
          <span
            className="fw-bold"
            style={{
              color: '#4f46e5',
              fontSize: '0.9rem',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}
          >
            Chế độ xem:
          </span>
          <SegmentedControl
            name="leaveViewMode"
            options={[
              { value: 'grid', label: 'Dạng lưới' },
              { value: 'table', label: 'Dạng bảng' },
            ]}
            value={viewMode}
            onChange={setViewMode}
          />
        </div>
      </div>

      {viewMode === 'table' ? (
        /* TABLE VIEW */
        <table className="data-table">
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Loại nghỉ</th>
              <th>Hình thức</th>
              <th>Thời gian nghỉ</th>
              <th>Lý do</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {leaveRequests.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-state text-center py-4">
                  Không có yêu cầu nghỉ phép nào trong tuần này.
                </td>
              </tr>
            ) : (
              leaveRequests.map((item: any) => {
                const staff = schedule.staffsCache.find(
                  (s: any) => String(s.id) === String(item.staffId)
                );
                const isPending = item.status === 'N' || item.status === 'PENDING';

                let timeDisplay = '';
                if (item.leaveKind === 'DAILY') {
                  const start = item.startDate
                    ? new Date(item.startDate).toLocaleDateString('vi-VN')
                    : '';
                  const end = item.endDate
                    ? new Date(item.endDate).toLocaleDateString('vi-VN')
                    : '';
                  timeDisplay = start === end ? start : `${start} - ${end}`;
                } else {
                  const date = item.shiftDate
                    ? new Date(item.shiftDate).toLocaleDateString('vi-VN')
                    : '';
                  const shiftDetail = schedule.getShiftDetails(item.shiftId);
                  timeDisplay = `${date} (${
                    shiftDetail ? shiftDetail.name : `Ca ${item.shiftId}`
                  })`;
                }

                let statusBadge = 'badge-outline';
                let statusText = 'Chờ duyệt';
                if (item.status === 'A' || item.status === 'APPROVED') {
                  statusBadge = 'badge-success';
                  statusText = 'Đã duyệt';
                } else if (item.status === 'R' || item.status === 'REJECTED') {
                  statusBadge = 'badge-danger';
                  statusText = 'Từ chối';
                }

                const handleApprove = async () => {
                  const conf = await showConfirm(
                    `Phê duyệt đơn nghỉ phép của ${staff?.fullName || `NV #${item.staffId}`}?`,
                    {
                      title: 'Phê duyệt nghỉ phép',
                      confirmText: 'Phê duyệt',
                      type: 'info',
                    }
                  );
                  if (conf) approveLeave(item.id);
                };

                const handleReject = async () => {
                  const conf = await showConfirm(
                    `Từ chối đơn nghỉ phép của ${staff?.fullName || `NV #${item.staffId}`}?`,
                    {
                      title: 'Từ chối nghỉ phép',
                      confirmText: 'Từ chối',
                      type: 'danger',
                    }
                  );
                  if (conf) rejectLeave(item.id);
                };

                return (
                  <tr key={item.id}>
                    <td>
                      <strong>{staff?.fullName || `ID: ${item.staffId}`}</strong>
                      <div className="text-muted text-xs">{staff?.code || ''}</div>
                    </td>
                    <td>{getLeaveTypeLabel(item.leaveType)}</td>
                    <td>{item.leaveKind === 'DAILY' ? 'Nghỉ ngày' : 'Nghỉ theo ca'}</td>
                    <td>{timeDisplay}</td>
                    <td>{item.reason || '-'}</td>
                    <td>
                      <span className={`badge ${statusBadge}`}>{statusText}</span>
                    </td>
                    <td>
                      {isPending && (
                        <div className="cell-actions">
                          <button
                            onClick={handleApprove}
                            className="btn btn-success btn-sm py-1 px-2"
                          >
                            Duyệt
                          </button>
                          <button
                            onClick={handleReject}
                            className="btn btn-danger btn-sm py-1 px-2"
                          >
                            Từ chối
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      ) : (
        /* GRID VIEW */
        <div className="schedule-grid-container">
          <table id="scheduleGridLeave" className="schedule-table">
            <thead>
              <tr>
                <th className="staff-header">Nhân viên</th>
                {week.daysOfWeek.map((day, idx) => (
                  <th
                    key={idx}
                    className="grid-header-day"
                    style={{ minWidth: '140px', textAlign: 'center' }}
                  >
                    <div className="fw-bold">{formatDateVi(formatYMD(day)).slice(0, 5)}</div>
                    <div
                      className="text-muted text-xs"
                      style={{ fontSize: '0.75rem', fontWeight: 500 }}
                    >
                      {['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'][idx]}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schedule.staffsCache.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-4 text-muted">
                    Chưa có nhân viên tại chi nhánh.
                  </td>
                </tr>
              ) : (
                schedule.staffsCache.map((staff: any) => {
                  const fullName = staff.fullName || 'Unknown';
                  const initials = fullName
                    .split(' ')
                    .map((n: string) => n[0])
                    .join('')
                    .toUpperCase()
                    .substring(0, 2);

                  return (
                    <tr key={staff.id}>
                      <td className="staff-cell">
                        <div className="staff-info-wrapper">
                          <div className="staff-avatar">{initials}</div>
                          <div className="staff-details">
                            <div className="staff-name fw-bold" style={{ fontSize: '0.85rem' }}>
                              {fullName}
                            </div>
                            <div
                              className="staff-meta text-muted text-xs"
                              style={{ fontSize: '0.7rem' }}
                            >
                              {staff.code || `ID_${staff.id}`} | {staff.position?.name || 'Chung'}
                            </div>
                          </div>
                        </div>
                      </td>
                      {week.daysOfWeek.map((day, idx) => {
                        const dateStr = formatYMD(day);

                        // Find matching leaves for this staff and date
                        const dayLeaves = leaveRequests.filter((lr) => {
                          if (String(lr.staffId) !== String(staff.id)) return false;
                          if (lr.leaveKind === 'DAILY') {
                            return dateStr >= lr.startDate && dateStr <= lr.endDate;
                          } else {
                            return lr.shiftDate === dateStr;
                          }
                        });

                        return (
                          <td
                            key={idx}
                            style={{
                              border: '1px solid rgba(226, 232, 240, 0.8)',
                              padding: '6px',
                              verticalAlign: 'top',
                              height: '95px',
                              background: 'rgba(255,255,255,0.01)',
                            }}
                          >
                            <div className="cell-shifts d-flex flex-column gap-1">
                              {dayLeaves.map((lr, lIdx) => {
                                const status = (lr.status || 'N').toUpperCase();
                                let color = '#f59e0b';
                                if (status === 'R' || status === 'REJECTED') color = '#94a3b8';
                                else if (status === 'A' || status === 'APPROVED') color = '#ef4444';

                                const shiftDetail = lr.shiftId
                                  ? schedule.getShiftDetails(lr.shiftId)
                                  : null;

                                return (
                                  <div
                                    key={lr.id || lIdx}
                                    className="shift-card leave-card"
                                    style={{
                                      borderLeft: `3px solid ${color}`,
                                      cursor: 'pointer',
                                      opacity: status === 'R' ? 0.65 : 1,
                                    }}
                                    onClick={() => setSelectedLeave(lr)}
                                  >
                                    <span className="shift-time" style={{ fontSize: '0.7rem' }}>
                                      Nghỉ: {lr.leaveKind === 'DAILY' ? 'Ngày' : 'Ca'}
                                    </span>
                                    {shiftDetail && (
                                      <span
                                        className="shift-zone"
                                        style={{ fontSize: '0.62rem', display: 'block', color }}
                                      >
                                        {shiftDetail.name ||
                                          `${shiftDetail.startTime?.slice(0, 5)}-${shiftDetail.endTime?.slice(0, 5)}`}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Leave Detail Modal */}
      {selectedLeave && (
        <LeaveRequestDetailModal
          leaveRequest={selectedLeave}
          schedule={schedule}
          onApprove={approveLeave}
          onReject={rejectLeave}
          onClose={() => {
            setSelectedLeave(null);
            const newParams = new URLSearchParams(searchParams);
            newParams.delete('leave');
            setSearchParams(newParams);
          }}
        />
      )}
    </div>
  );
};

export default LeaveRequestsTab;
