import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '@/apis';
import { showConfirm } from '@/components/common/ConfirmModal';
import { formatDate, formatYMD, getApproveStatusLabelAndClass } from '@/utils/dateHelper';
import type { ScheduleDataState, WeekNavigation } from '../../types/schedule.types';
import SegmentedControl from '@/components/common/SegmentedControl';
import DesiredShiftDetailModal from './DesiredShiftDetailModal';
import { useTranslation } from 'react-i18next';
import DataGrid from '@/components/common/DataGrid';
import ActionButton from '@/components/common/ActionButton';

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
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const desiredId = searchParams.get('id');

  const [viewMode, setViewMode] = useState<string>(desiredId ? 'table' : 'grid');
  const [selectedDesired, setSelectedDesired] = useState<any>(null);
  const todayStr = formatYMD(new Date());

  useEffect(() => {
    if (desiredId) {
      api.schedule
        .getDesiredShiftRequestById(desiredId)
        .then((res) => {
          const ds = res.data?.data;
          if (ds) {
            setSelectedDesired(ds);
            if (ds.workDate) {
              week.navigateToWeekOf(new Date(ds.workDate));
            }
          }
        })
        .catch((err) => {
          console.error('Lỗi khi tải thông tin ca đăng ký:', err);
        });
    }
  }, [desiredId, week]);

  if (isDesiredLoading) {
    return (
      <div className="text-center py-5 text-muted">{t('manager.schedule.desiredTab.loading')}</div>
    );
  }

  return (
    <div id="gridByDesired" className="sub-tab-pane active">
      {/* Controls Bar for View Mode */}
      <div
        className="desired-controls-bar mb-3 d-flex justify-content-between align-items-center"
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
            {t('manager.schedule.desiredTab.viewMode')}
          </span>
          <SegmentedControl
            name="desiredViewMode"
            options={[
              { value: 'grid', label: t('manager.schedule.desiredTab.viewGrid') },
              { value: 'table', label: t('manager.schedule.desiredTab.viewTable') },
            ]}
            value={viewMode}
            onChange={setViewMode}
          />
        </div>
      </div>

      {viewMode === 'table' ? (
        /* TABLE VIEW */
        <DataGrid
          rows={desiredShifts}
          emptyDataText={t('manager.schedule.desiredTab.empty')}
          loading={isDesiredLoading}
          loadingText={t('manager.schedule.desiredTab.loading')}
          showActionColumn
          columns={[
            {
              id: 'staff',
              header: t('manager.schedule.desiredTab.staff'),
              render: (item) => {
                const staff = schedule.staffsCache.find(
                  (s: any) => String(s.id) === String(item.staffId)
                );
                return (
                  <>
                    <strong>{staff?.fullName || `ID: ${item.staffId}`}</strong>
                    <div className="text-muted text-xs">{staff?.code || ''}</div>
                  </>
                );
              },
            },
            {
              id: 'shift',
              header: t('manager.schedule.desiredTab.shift'),
              render: (item) => {
                const shift = schedule.getShiftDetails(item.shiftId);
                return shift ? (
                  <div>
                    <strong>{shift.name}</strong>
                    <div className="text-muted text-xs">
                      {shift.startTime?.slice(0, 5)} - {shift.endTime?.slice(0, 5)}
                    </div>
                  </div>
                ) : (
                  `Ca ID: ${item.shiftId}`
                );
              },
            },
            {
              id: 'workDate',
              header: t('manager.schedule.desiredTab.date'),
              render: (item) => (item.workDate ? formatDate(item.workDate) : ''),
            },
            {
              id: 'reason',
              header: t('manager.schedule.desiredTab.reason'),
              render: (item) => item.reason || '-',
            },
            {
              id: 'status',
              header: t('manager.schedule.desiredTab.status'),
              render: (item) => {
                const statusInfo = getApproveStatusLabelAndClass(item.approveStatus);
                return <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.text}</span>;
              },
            },
          ]}
          actionColumnRender={(item) => {
            const isPending = item.approveStatus === 'N' || item.approveStatus === 'PENDING';
            const staff = schedule.staffsCache.find(
              (s: any) => String(s.id) === String(item.staffId)
            );
            const handleApprove = async () => {
              const conf = await showConfirm(
                t('manager.schedule.desiredTab.approveConfirm', {
                  name: staff?.fullName || `NV #${item.staffId}`,
                }),
                {
                  title: t('manager.schedule.desiredTab.approveTitle'),
                  confirmText: t('manager.schedule.desiredTab.approve'),
                  type: 'info',
                }
              );
              if (conf) approveDesired(item.id);
            };

            const handleReject = async () => {
              const conf = await showConfirm(
                t('manager.schedule.desiredTab.rejectConfirm', {
                  name: staff?.fullName || `NV #${item.staffId}`,
                }),
                {
                  title: t('manager.schedule.desiredTab.rejectTitle'),
                  confirmText: t('manager.schedule.desiredTab.reject'),
                  type: 'danger',
                }
              );
              if (conf) rejectDesired(item.id);
            };
            return (
              <div className="cell-actions">
                <ActionButton
                  type="view"
                  onClick={() => setSelectedDesired(item)}
                  visible={!isPending}
                />
                <ActionButton
                  type="approve"
                  onClick={handleApprove}
                  disabled={!isPending}
                  visible={isPending}
                />
                <ActionButton
                  type="reject"
                  onClick={handleReject}
                  disabled={!isPending}
                  visible={isPending}
                />
              </div>
            );
          }}
        />
      ) : (
        /* GRID VIEW */
        <div className="schedule-grid-container">
          <table id="scheduleGridDesired" className="schedule-table">
            <thead>
              <tr>
                <th className="staff-header">{t('manager.schedule.desiredTab.staff')}</th>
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
                    {t('manager.schedule.desiredTab.emptyStaff')}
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

                        // Find matching desired shifts for this staff and date
                        const dayDesired = desiredShifts.filter(
                          (ds) => String(ds.staffId) === String(staff.id) && ds.workDate === dateStr
                        );

                        return (
                          <td
                            key={idx}
                            className={`schedule-grid-cell desired-day-cell is-day-end ${isToday ? 'is-today' : ''}`}
                          >
                            <div className="cell-shifts d-flex flex-column gap-1">
                              {dayDesired.map((ds, dsIdx) => {
                                const status = (ds.approveStatus || 'N').toUpperCase();
                                const isApproved = status === 'A' || status === 'APPROVED';
                                const isRejected = status === 'R' || status === 'REJECTED';
                                const stateClass = isApproved
                                  ? ''
                                  : isRejected
                                    ? 'desired-rejected'
                                    : 'desired-pending';

                                const shiftDetail = ds.shiftId
                                  ? schedule.getShiftDetails(ds.shiftId)
                                  : null;

                                return (
                                  <div
                                    key={ds.id || dsIdx}
                                    className={`shift-card desired-shift-card ${stateClass}`}
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => setSelectedDesired(ds)}
                                  >
                                    <span className="shift-zone" style={{ fontSize: '0.72rem' }}>
                                      {t('manager.schedule.zoneGrid.desired')}
                                    </span>
                                    {shiftDetail && (
                                      <span
                                        className="shift-card-subtitle"
                                        style={{ fontSize: '0.68rem', display: 'block' }}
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
          const newParams = new URLSearchParams(searchParams);
          newParams.delete('id');
          setSearchParams(newParams);
          setSelectedDesired(null);
        }}
        onApprove={approveDesired}
        onReject={rejectDesired}
      />
    </div>
  );
};

export default DesiredShiftsTab;
