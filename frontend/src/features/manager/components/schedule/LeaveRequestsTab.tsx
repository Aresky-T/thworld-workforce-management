import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '@/apis';
import { showConfirm } from '@/components/common/ConfirmModal';
import { formatDate, formatYMD, getApproveStatusLabelAndClass } from '@/utils/dateHelper';
import type { ScheduleDataState, WeekNavigation } from '../../types/schedule.types';
import SegmentedControl from '@/components/common/SegmentedControl';
import LeaveRequestDetailModal from './LeaveRequestDetailModal';
import { useTranslation } from 'react-i18next';
import { CheckCircle, CircleX } from 'lucide-react';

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
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const leaveId = searchParams.get('id');

  const [viewMode, setViewMode] = useState<string>(leaveId ? 'table' : 'grid');
  const [selectedLeave, setSelectedLeave] = useState<any>(null);

  useEffect(() => {
    if (leaveId) {
      api.schedule
        .getLeaveRequestById(leaveId)
        .then((res) => {
          const lr = res.data?.data;
          if (lr) {
            setSelectedLeave(lr);

            const dateStr = lr.leaveKind === 'DAILY' ? lr.startDate : lr.shiftDate;
            if (dateStr) {
              week.navigateToWeekOf(new Date(dateStr));
            }
          }
        })
        .catch((err) => {
          console.error('Lỗi khi tải thông tin đơn nghỉ phép:', err);
        });
    }
  }, [leaveId, week]);

  if (isLeaveLoading) {
    return (
      <div className="text-center py-5 text-muted">{t('manager.schedule.leaveTab.loading')}</div>
    );
  }

  // Helper to translate leave type
  const getLeaveTypeLabel = (type: string) => {
    switch (type) {
      case 'PERSONAL':
        return t('manager.schedule.leaveDetailModal.types.PERSONAL');
      case 'SICK_LEAVE':
        return t('manager.schedule.leaveDetailModal.types.SICK_LEAVE');
      case 'ANNUAL_LEAVE':
        return t('manager.schedule.leaveDetailModal.types.ANNUAL_LEAVE');
      case 'UNPAID':
        return t('manager.schedule.leaveDetailModal.types.UNPAID');
      case 'MATERNITY':
        return t('manager.schedule.leaveDetailModal.types.MATERNITY');
      case 'SHIFT_LEAVE':
        return t('manager.schedule.leaveDetailModal.shiftKind');
      default:
        return type;
    }
  };

  const todayStr = formatYMD(new Date());

  return (
    <div id="gridByLeave" className="sub-tab-pane active">
      {/* Controls Bar for View Mode */}
      <div
        className="leave-controls-bar mb-3 d-flex justify-content-between align-items-center"
        style={{
          padding: '10px 16px',
          borderRadius: '12px',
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
            {t('manager.schedule.leaveTab.viewMode')}
          </span>
          <SegmentedControl
            name="leaveViewMode"
            options={[
              { value: 'grid', label: t('manager.schedule.leaveTab.viewGrid') },
              { value: 'table', label: t('manager.schedule.leaveTab.viewTable') },
            ]}
            value={viewMode}
            onChange={setViewMode}
          />
        </div>
      </div>

      {viewMode === 'table' ? (
        /* TABLE VIEW */
        <div className="table-container" style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('manager.schedule.leaveTab.staff')}</th>
                <th>{t('manager.schedule.leaveTab.leaveType')}</th>
                <th>{t('manager.schedule.leaveTab.leaveKind')}</th>
                <th>{t('manager.schedule.leaveTab.time')}</th>
                <th>{t('manager.schedule.leaveTab.reason')}</th>
                <th>{t('manager.schedule.leaveTab.status')}</th>
                <th>{t('manager.schedule.leaveTab.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {leaveRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state text-center py-4">
                    {t('manager.schedule.leaveTab.empty')}
                  </td>
                </tr>
              ) : (
                leaveRequests.map((item: any) => {
                  const staff = schedule.staffsCache.find(
                    (s: any) => String(s.id) === String(item.staffId)
                  );
                  const isPending = item.status === 'N' || item.status === 'PENDING';
                  const isDailyLeave = item.leaveKind === 'DAILY';

                  let timeDisplay;
                  if (isDailyLeave) {
                    const start = item.startDate ? formatDate(item.startDate) : '';
                    const end = item.endDate ? formatDate(item.endDate) : '';
                    timeDisplay = start === end ? start : `${start} - ${end}`;
                  } else {
                    const date = item.shiftDate ? formatDate(item.shiftDate) : '';
                    const shiftDetail = schedule.getShiftDetails(item.shiftId);
                    timeDisplay = `${date} (${
                      shiftDetail ? shiftDetail.name : `Ca ${item.shiftId}`
                    })`;
                  }

                  const statusInfo = getApproveStatusLabelAndClass(item.status);

                  const handleApprove = async () => {
                    const conf = await showConfirm(
                      t('manager.schedule.leaveTab.approveConfirm', {
                        name: staff?.fullName || `NV #${item.staffId}`,
                      }),
                      {
                        title: t('manager.schedule.leaveTab.approveTitle'),
                        confirmText: t('manager.schedule.leaveTab.approve'),
                        type: 'info',
                      }
                    );
                    if (conf) approveLeave(item.id);
                  };

                  const handleReject = async () => {
                    const conf = await showConfirm(
                      t('manager.schedule.leaveTab.rejectConfirm', {
                        name: staff?.fullName || `NV #${item.staffId}`,
                      }),
                      {
                        title: t('manager.schedule.leaveTab.rejectTitle'),
                        confirmText: t('manager.schedule.leaveTab.reject'),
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
                      <td>
                        {item.leaveKind === 'DAILY'
                          ? t('manager.schedule.leaveTab.daily')
                          : t('manager.schedule.leaveTab.shiftKind')}
                      </td>
                      <td>{timeDisplay}</td>
                      <td>{item.reason || '-'}</td>
                      <td>
                        <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.text}</span>
                      </td>
                      <td>
                        {isPending ? (
                          <div className="cell-actions">
                            <button
                              onClick={handleApprove}
                              className="btn btn-success btn-sm py-1 px-2"
                            >
                              {t('manager.schedule.leaveTab.approve')}
                            </button>
                            <button
                              onClick={handleReject}
                              className="btn btn-danger btn-sm py-1 px-2"
                            >
                              {t('manager.schedule.leaveTab.reject')}
                            </button>
                          </div>
                        ) : (
                          <button
                            className="btn btn-sm btn-outline"
                            title={t('common.action.view')}
                            onClick={() => setSelectedLeave(item)}
                          >
                            {t('common.action.view')}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* GRID VIEW */
        <div className="schedule-grid-container">
          <table id="scheduleGridLeave" className="schedule-table">
            <thead>
              <tr>
                <th className="staff-header">{t('manager.schedule.leaveTab.staff')}</th>
                {week.daysOfWeek.map((day, idx) => {
                  const dateStr = formatYMD(day);
                  const isToday = dateStr === todayStr;
                  return (
                    <th
                      key={idx}
                      className={`grid-header-day ${isToday ? 'is-today' : ''}`}
                      style={{ minWidth: '140px', textAlign: 'center' }}
                    >
                      <div className="grid-header-day-inner">
                        <div
                          className="grid-header-day-title"
                          style={{ fontSize: '0.75rem', fontWeight: 500 }}
                        >
                          {isToday && <span className="today-dot" title={t('common.today')} />}
                          <span className='fw-bold'>
                            {t(
                              `common.days.${['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'][idx]}`
                            )}
                          </span>
                        </div>
                        <div className="grid-header-day-date">
                          {formatDate(formatYMD(day)).slice(0, 5)}
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {schedule.staffsCache.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-4 text-muted">
                    {t('manager.schedule.leaveTab.emptyStaff')}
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
                              {staff.code || `ID_${staff.id}`} |{' '}
                              {staff.position?.name || t('manager.schedule.staffGrid.general')}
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
                              padding: '1rem',
                              background: 'rgba(255,255,255,0.01)',
                            }}
                          >
                            <div className="cell-shifts d-flex justify-content-between gap-2">
                              {dayLeaves.map((lr, lIdx) => {
                                console.log(lr);
                                const status = (lr.status || 'N').toUpperCase();
                                const isApproved = status === 'A';
                                const isRejected = status === 'R';

                                let color = '#f59e0b';
                                if (isRejected) color = '#94a3b8';
                                else if (isApproved) color = '#ef4444';

                                const shiftDetail = lr.shiftId
                                  ? schedule.getShiftDetails(lr.shiftId)
                                  : null;

                                let statusText;
                                let badgeClass = 'badge';
                                if (status === 'A' || status === 'APPROVED') {
                                  statusText = t('common.approveStatus.APPROVED');
                                  badgeClass += ' badge-success';
                                } else if (status === 'R' || status === 'REJECTED') {
                                  statusText = t('common.approveStatus.REJECTED');
                                  badgeClass += ' badge-danger';
                                } else {
                                  statusText = t('common.approveStatus.PENDING');
                                  badgeClass += ' badge-pending';
                                }

                                return (
                                  <div
                                    key={lr.id || lIdx}
                                    className="shift-card leave-card gap-1"
                                    style={{
                                      borderLeft: `3px solid ${color} !important`,
                                      cursor: 'pointer',
                                      opacity: status === 'R' ? 0.65 : 1,
                                    }}
                                    onClick={() => setSelectedLeave(lr)}
                                  >
                                    <span className="shift-time" style={{ fontSize: '0.7rem' }}>
                                      {t('manager.schedule.staffGrid.leavePrefix')}
                                      {lr.leaveKind === 'DAILY'
                                        ? t('manager.schedule.leaveTab.dailyShort')
                                        : t('manager.schedule.leaveTab.shiftShort')}
                                    </span>
                                    {shiftDetail && (
                                      <span
                                        className="text-muted"
                                        style={{
                                          fontSize: '0.7rem !important',
                                          display: 'block',
                                        }}
                                      >
                                        (
                                        {shiftDetail.name ||
                                          `${shiftDetail.startTime?.slice(0, 5)}-${shiftDetail.endTime?.slice(0, 5)}`}
                                        )
                                      </span>
                                    )}
                                    <span className={`${badgeClass} d-flex gap-2`}>
                                      {isApproved && <CheckCircle size={12} />}
                                      {isRejected && <CircleX size={12} />}
                                      {statusText}
                                    </span>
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
            const newParams = new URLSearchParams(searchParams);
            newParams.delete('id');
            setSearchParams(newParams);
            setSelectedLeave(null);
          }}
        />
      )}
    </div>
  );
};

export default LeaveRequestsTab;
