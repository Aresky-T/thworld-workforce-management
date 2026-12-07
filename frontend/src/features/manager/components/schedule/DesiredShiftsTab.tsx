import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '@/apis';
import { showConfirm } from '@/components/common/ConfirmModal';
import { formatDate, formatYMD, getApproveStatusLabelAndClass } from '@/utils/dateHelper';
import type { ScheduleDataState, WeekNavigation } from '../../types/schedule.types';
import SegmentedControl from '@/components/common/SegmentedControl';
import DesiredShiftDetailModal from './DesiredShiftDetailModal';
import { useTranslation } from 'react-i18next';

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
              color: '#4f46e5',
              fontSize: '0.9rem',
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
        <div className="table-container" style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('manager.schedule.desiredTab.staff')}</th>
                <th>{t('manager.schedule.desiredTab.shift')}</th>
                <th>{t('manager.schedule.desiredTab.date')}</th>
                <th>{t('manager.schedule.desiredTab.reason')}</th>
                <th>{t('manager.schedule.desiredTab.status')}</th>
                <th>{t('manager.schedule.desiredTab.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {desiredShifts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state text-center py-4">
                    {t('manager.schedule.desiredTab.empty')}
                  </td>
                </tr>
              ) : (
                desiredShifts.map((item: any) => {
                  const staff = schedule.staffsCache.find(
                    (s: any) => String(s.id) === String(item.staffId)
                  );
                  const shift = schedule.getShiftDetails(item.shiftId);
                  const isPending = item.approveStatus === 'N' || item.approveStatus === 'PENDING';

                  const statusInfo = getApproveStatusLabelAndClass(item.approveStatus);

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
                      <td>{item.workDate ? formatDate(item.workDate) : ''}</td>
                      <td>{item.reason || '-'}</td>
                      <td>
                        <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.text}</span>
                      </td>
                      <td>
                        {isPending ? (
                          <div className="d-flex gap-1">
                            <button
                              onClick={handleApprove}
                              className="btn btn-success btn-sm py-1 px-2"
                            >
                              {t('manager.schedule.desiredTab.approve')}
                            </button>
                            <button
                              onClick={handleReject}
                              className="btn btn-danger btn-sm py-1 px-2"
                            >
                              {t('manager.schedule.desiredTab.reject')}
                            </button>
                          </div>
                        ) : (
                          <button
                            className="btn btn-sm btn-outline"
                            title={t('common.action.view')}
                            onClick={() => setSelectedDesired(item)}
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
                                      {t('manager.schedule.zoneGrid.desired')}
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
