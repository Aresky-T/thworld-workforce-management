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
import DataGrid from '@/components/common/DataGrid';
import ActionButton from '@/components/common/ActionButton';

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
              color: 'var(--color-primary-text)',
              fontSize: '0.85rem',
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
        <DataGrid
          rows={leaveRequests}
          emptyDataText={t('manager.schedule.leaveTab.empty')}
          loading={isLeaveLoading}
          loadingText={t('manager.schedule.leaveTab.loading')}
          columns={[
            {
              id: 'staff',
              header: t('manager.schedule.leaveTab.staff'),
              render: (req) => {
                const staff = schedule.staffsCache.find(
                  (s: any) => String(s.id) === String(req.staffId)
                );
                return (
                  <>
                    <strong>{staff?.fullName || `ID: ${req.staffId}`}</strong>
                    <div className="text-muted text-xs">{staff?.code || ''}</div>
                  </>
                );
              },
            },
            {
              id: 'leaveType',
              header: t('manager.schedule.leaveTab.leaveType'),
              render: (req) => getLeaveTypeLabel(req.leaveType),
            },
            {
              id: 'leaveKind',
              header: t('manager.schedule.leaveTab.leaveKind'),
              render: (req) =>
                req.leaveKind === 'DAILY'
                  ? t('manager.schedule.leaveTab.daily')
                  : t('manager.schedule.leaveTab.shiftKind'),
            },
            {
              id: 'time',
              header: t('manager.schedule.leaveTab.time'),
              render: (req) => {
                if (req.leaveKind === 'DAILY') {
                  const start = req.startDate ? formatDate(req.startDate) : '';
                  const end = req.endDate ? formatDate(req.endDate) : '';
                  return start === end ? start : `${start} - ${end}`;
                } else {
                  const date = req.shiftDate ? formatDate(req.shiftDate) : '';
                  const shiftDetail = schedule.getShiftDetails(req.shiftId);
                  return `${date} (${shiftDetail ? shiftDetail.name : `Ca ${req.shiftId}`})`;
                }
              },
            },
            {
              id: 'reason',
              header: t('manager.schedule.leaveTab.reason'),
              render: (req) => req.reason || '-',
            },
            {
              id: 'status',
              header: t('manager.schedule.leaveTab.status'),
              render: (req) => {
                const statusInfo = getApproveStatusLabelAndClass(req.status);
                return <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.text}</span>;
              },
            },
          ]}
          showActionColumn={true}
          actionColumnRender={(req) => {
            const isPending = req.status === 'N' || req.status === 'PENDING';
            const staff = schedule.staffsCache.find(
              (s: any) => String(s.id) === String(req.staffId)
            );
            const handleApprove = async () => {
              const conf = await showConfirm(
                t('manager.schedule.leaveTab.approveConfirm', {
                  name: staff?.fullName || `NV #${req.staffId}`,
                }),
                {
                  title: t('manager.schedule.leaveTab.approveTitle'),
                  confirmText: t('manager.schedule.leaveTab.approve'),
                  type: 'info',
                }
              );
              if (conf) approveLeave(req.id);
            };

            const handleReject = async () => {
              const conf = await showConfirm(
                t('manager.schedule.leaveTab.rejectConfirm', {
                  name: staff?.fullName || `NV #${req.staffId}`,
                }),
                {
                  title: t('manager.schedule.leaveTab.rejectTitle'),
                  confirmText: t('manager.schedule.leaveTab.reject'),
                  type: 'danger',
                }
              );
              if (conf) rejectLeave(req.id);
            };

            return (
              <div className="cell-actions">
                <ActionButton
                  type="view"
                  visible={!isPending}
                  onClick={() => setSelectedLeave(req)}
                />
                <ActionButton type="approve" visible={isPending} onClick={handleApprove} />
                <ActionButton type="reject" visible={isPending} onClick={handleReject} />
              </div>
            );
          }}
        />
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
                          <span className="fw-bold">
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
                        const isToday = dateStr === todayStr;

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
                            className={`schedule-grid-cell leave-day-cell is-day-end ${isToday ? 'is-today' : ''}`}
                          >
                            <div className="cell-shifts d-flex flex-column gap-2">
                              {dayLeaves.map((lr, lIdx) => {
                                const status = (lr.status || 'N').toUpperCase();
                                const isApproved = status === 'A' || status === 'APPROVED';
                                const isRejected = status === 'R' || status === 'REJECTED';

                                const cardStateClass = isApproved
                                  ? ''
                                  : isRejected
                                    ? 'leave-rejected'
                                    : 'leave-pending';

                                const shiftDetail = lr.shiftId
                                  ? schedule.getShiftDetails(lr.shiftId)
                                  : null;

                                let statusText;
                                let badgeClass = 'badge';
                                if (isApproved) {
                                  statusText = t('common.approveStatus.APPROVED');
                                  badgeClass += ' badge-success';
                                } else if (isRejected) {
                                  statusText = t('common.approveStatus.REJECTED');
                                  badgeClass += ' badge-danger';
                                } else {
                                  statusText = t('common.approveStatus.PENDING');
                                  badgeClass += ' badge-pending';
                                }

                                return (
                                  <div
                                    key={lr.id || lIdx}
                                    className={`shift-card leave-card ${cardStateClass} gap-1`}
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => setSelectedLeave(lr)}
                                  >
                                    <span className="shift-time" style={{ fontSize: '0.72rem' }}>
                                      {t('manager.schedule.staffGrid.leavePrefix')}
                                      {lr.leaveKind === 'DAILY'
                                        ? t('manager.schedule.leaveTab.dailyShort')
                                        : t('manager.schedule.leaveTab.shiftShort')}
                                    </span>
                                    {shiftDetail && (
                                      <span
                                        className="text-muted"
                                        style={{
                                          fontSize: '0.7rem',
                                          display: 'block',
                                        }}
                                      >
                                        (
                                        {shiftDetail.name ||
                                          `${shiftDetail.startTime?.slice(0, 5)}-${shiftDetail.endTime?.slice(0, 5)}`}
                                        )
                                      </span>
                                    )}
                                    <span
                                      className={`${badgeClass} d-inline-flex align-items-center gap-1`}
                                    >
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
