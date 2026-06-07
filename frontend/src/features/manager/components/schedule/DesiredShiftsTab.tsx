import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '@/apis';
import { showConfirm } from '@/components/common/ConfirmModal';
import { formatDateVi, formatYMD } from '@/utils/dateHelper';
import type { ScheduleDataState, WeekNavigation } from '../../types/schedule.types';
import SegmentedControl from '@/components/common/SegmentedControl';
import DesiredShiftDetailModal from './DesiredShiftDetailModal';

interface DesiredShiftsTabProps {
  week: WeekNavigation;
  schedule: ScheduleDataState;
  desiredShifts: any[];
  isDesiredLoading: boolean;
  approveDesired: (id: string) => void;
  rejectDesired: (id: string) => void;
}

export const DesiredShiftsTab: React.FC<DesiredShiftsTabProps> = ({
  week,
  schedule,
  desiredShifts,
  isDesiredLoading,
  approveDesired,
  rejectDesired,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const desiredId = searchParams.get('desired');

  const [viewMode, setViewMode] = useState<string>(desiredId ? 'table' : 'grid');
  const [selectedDesired, setSelectedDesired] = useState<any>(null);

  useEffect(() => {
    if (desiredId) {
      api.schedule.getDesiredShiftRequestById(desiredId)
        .then((res) => {
          const ds = res.data?.data;
          if (ds) {
            setSelectedDesired(ds);

            const dateStr = ds.workDate;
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
          console.error('Lỗi khi tải thông tin ca đăng ký:', err);
        });
    }
  }, [desiredId, week]);

  if (isDesiredLoading) {
    return <div className="text-center py-5 text-muted">Đang tải danh sách đăng ký ca...</div>;
  }

  return (
    <div id="gridByDesired" className="sub-tab-pane active">
      {/* Controls Bar for View Mode */}
      <div
        className="desired-controls-bar mb-3 d-flex justify-content-between align-items-center"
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
            name="desiredViewMode"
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
              <th>Ca trực đăng ký</th>
              <th>Ngày trực</th>
              <th>Lý do đăng ký</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {desiredShifts.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-state text-center py-4">
                  Không có yêu cầu đăng ký ca nào trong tuần này.
                </td>
              </tr>
            ) : (
              desiredShifts.map((item: any) => {
                const staff = schedule.staffsCache.find(
                  (s: any) => String(s.id) === String(item.staffId)
                );
                const shift = schedule.getShiftDetails(item.shiftId);
                const isPending = item.approveStatus === 'N' || item.approveStatus === 'PENDING';

                let statusBadge = 'badge-outline';
                let statusText = 'Chờ duyệt';
                if (item.approveStatus === 'A' || item.approveStatus === 'APPROVED') {
                  statusBadge = 'badge-success';
                  statusText = 'Đã duyệt';
                } else if (item.approveStatus === 'R' || item.approveStatus === 'REJECTED') {
                  statusBadge = 'badge-error';
                  statusText = 'Từ chối';
                }

                const handleApprove = async () => {
                  const conf = await showConfirm(
                    `Phê duyệt đăng ký ca làm của ${staff?.fullName || `NV #${item.staffId}`}?`,
                    {
                      title: 'Phê duyệt ca đăng ký',
                      confirmText: 'Phê duyệt',
                      type: 'info',
                    }
                  );
                  if (conf) approveDesired(item.id);
                };

                const handleReject = async () => {
                  const conf = await showConfirm(
                    `Từ chối đăng ký ca làm của ${staff?.fullName || `NV #${item.staffId}`}?`,
                    {
                      title: 'Từ chối đăng ký ca làm',
                      confirmText: 'Từ chối',
                      type: 'danger',
                    }
                  );
                  if (conf) rejectDesired(item.id);
                };

                return (
                  <tr key={item.id}>
                    <td>
                      <strong>{staff?.fullName || `ID: ${item.staffId}`}</strong>
                      <div className="text-muted text-xs">{staff?.code || ''}</div>
                    </td>
                    <td>
                      {shift ? (
                        <div>
                          <strong>{shift.name}</strong>
                          <div className="text-muted text-xs">
                            {shift.startTime?.slice(0, 5)} - {shift.endTime?.slice(0, 5)}
                          </div>
                        </div>
                      ) : (
                        `Ca ID: ${item.shiftId}`
                      )}
                    </td>
                    <td>
                      {item.workDate ? new Date(item.workDate).toLocaleDateString('vi-VN') : ''}
                    </td>
                    <td>{item.reason || '-'}</td>
                    <td>
                      <span className={`badge ${statusBadge}`}>{statusText}</span>
                    </td>
                    <td>
                      {isPending && (
                        <div className="d-flex gap-1">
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
          <table id="scheduleGridDesired" className="schedule-table">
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

                        // Find matching desired shifts for this staff and date
                        const dayDesired = desiredShifts.filter(
                          (ds) => String(ds.staffId) === String(staff.id) && ds.workDate === dateStr
                        );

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
                              {dayDesired.map((ds, dsIdx) => {
                                const status = (ds.approveStatus || 'N').toUpperCase();
                                let color = '#f59e0b';
                                if (status === 'A' || status === 'APPROVED') {
                                  color = '#10b981';
                                } else if (status === 'R' || status === 'REJECTED') {
                                  color = '#94a3b8';
                                }

                                const shiftDetail = ds.shiftId
                                  ? schedule.getShiftDetails(ds.shiftId)
                                  : null;

                                return (
                                  <div
                                    key={ds.id || dsIdx}
                                    className="shift-card desired-shift-card"
                                    style={{
                                      borderLeft: `3px solid ${color}`,
                                      cursor: 'pointer',
                                      opacity: status === 'R' ? 0.65 : 1,
                                    }}
                                    onClick={() => setSelectedDesired(ds)}
                                  >
                                    <span
                                      className="shift-time"
                                      style={{ color, fontWeight: 'bold', fontSize: '0.7rem' }}
                                    >
                                      Mong muốn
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

      {/* Desired Shift Detail Modal */}
      <DesiredShiftDetailModal
        desiredShift={selectedDesired}
        schedule={schedule}
        onClose={() => {
          setSelectedDesired(null);
          const newParams = new URLSearchParams(searchParams);
          newParams.delete('desired');
          setSearchParams(newParams);
        }}
        onApprove={approveDesired}
        onReject={rejectDesired}
      />
    </div>
  );
};

export default DesiredShiftsTab;
