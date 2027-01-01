import React, { useState, useMemo } from 'react';
import { Search, Plus, MapPin, CheckCircle, SquarePen, Clock, Users } from 'lucide-react';
import { formatDate, formatYMD } from '@/utils/dateHelper';
import { useTranslation } from 'react-i18next';
import type {
  WeekNavigation,
  ScheduleDataState,
  SolverStaff,
  SolverShift,
  SolverUnavailableShift,
  SolverDesiredShift,
  SolverShiftAssignment,
} from '../../types/schedule.types';
import SegmentedControl from '@/components/common/SegmentedControl';
import LeaveRequestDetailModal from './LeaveRequestDetailModal';
import DesiredShiftDetailModal from './DesiredShiftDetailModal';

interface StaffScheduleGridProps {
  week: WeekNavigation;
  schedule: ScheduleDataState;
  desiredShifts?: any[];
  isEditMode?: boolean;
  onEditAssignment?: (assignment: any) => void;
  onAddAssignment?: (staff: SolverStaff, dateStr: string, shift?: SolverShift) => void;
  approveLeave: (id: string) => void;
  rejectLeave: (id: string) => void;
  approveDesired: (id: string) => void;
  rejectDesired: (id: string) => void;
}

const timeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
};

const checkShiftOverlap = (shift1: any, shift2: any): boolean => {
  const s1 = timeToMinutes(shift1.startTime || '');
  let e1 = timeToMinutes(shift1.endTime || '');
  if (e1 <= s1) e1 += 24 * 60;

  const s2 = timeToMinutes(shift2.startTime || '');
  let e2 = timeToMinutes(shift2.endTime || '');
  if (e2 <= s2) e2 += 24 * 60;

  return Math.max(s1, s2) < Math.min(e1, e2);
};

export const StaffScheduleGrid: React.FC<StaffScheduleGridProps> = ({
  week,
  schedule,
  // desiredShifts = [],
  isEditMode = false,
  onEditAssignment,
  onAddAssignment,
  approveLeave,
  rejectLeave,
  approveDesired,
  rejectDesired,
}) => {
  const { t } = useTranslation();
  const [filterValue, setFilterValue] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals for details
  const [selectedLeave, setSelectedLeave] = useState<any>(null);
  const [selectedDesired, setSelectedDesired] = useState<any>(null);

  const sortedShifts = useMemo(() => {
    return [...(schedule.scheduleData?.shifts || [])].sort((a, b) => {
      if (!a.startTime) return -1;
      if (!b.startTime) return 1;
      return a.startTime.localeCompare(b.startTime);
    });
  }, [schedule.scheduleData?.shifts]);

  const filteredStaffs = useMemo(() => {
    return schedule.staffsCache.filter((staff) => {
      if (!staff.id) return false;

      const matchesSearch =
        staff.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        staff.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (staff.id || '').includes(searchQuery);

      if (!matchesSearch) return false;

      if (filterValue === 'all') return true;

      const hasAnyAssignment = week.daysOfWeek.some((day) => {
        const dateStr = formatYMD(day);
        return schedule.getStaffDayShifts(staff.id || '', dateStr).length > 0;
      });

      if (filterValue === 'scheduled') return hasAnyAssignment;
      if (filterValue === 'unscheduled') return !hasAnyAssignment;

      return true;
    });
  }, [filterValue, searchQuery, week.daysOfWeek, schedule]);

  const isStaffBusy = (staffId: number, dateStr: string, shift: SolverShift) => {
    return schedule.assignmentsList.some((a: any) => {
      const assignStaffId = a.staff?.id || a.staffId;
      if (String(assignStaffId) !== String(staffId) || a.workDate !== dateStr) return false;
      const assignShift = schedule.getShiftDetails(a.shift?.id || a.shiftId);
      return assignShift && checkShiftOverlap(assignShift, shift);
    });
  };

  const isStaffOnLeave = (staff: any, dateStr: string, shift: SolverShift) => {
    if (!staff || !staff.unavailableShifts) return false;
    return staff.unavailableShifts.some((unavailable: any) => {
      const status = (unavailable.status || 'N').toUpperCase();
      if (status === 'R' || status === 'REJECTED' || status === 'CANCELLED' || status === 'C') {
        return false;
      }
      if (unavailable.leaveKind === 'DAILY') {
        return dateStr >= unavailable.startDate && dateStr <= unavailable.endDate;
      } else if (unavailable.shiftDate === dateStr) {
        if (!unavailable.shiftId) return true;
        if (String(unavailable.shiftId) === String(shift.id)) return true;
        const leaveShift = schedule.getShiftDetails(unavailable.shiftId);
        if (leaveShift && checkShiftOverlap(leaveShift, shift)) return true;
      }
      return false;
    });
  };

  if (schedule.isScheduleLoading) {
    return <div className="text-center py-5 text-muted">{t('manager.schedule.loading')}</div>;
  }

  const todayStr = formatYMD(new Date());

  const renderShiftAssignmentCards = (assignments: SolverShiftAssignment[]) => {
    return assignments.map((assign: any, aIdx: number) => {
      const zone = schedule.getZoneDetails(assign.zone?.id || assign.zoneId);
      const isDraft = (assign.isNew || !assign.id) && isEditMode;
      return (
        <div
          key={assign.id || aIdx}
          className={`shift-card ${isDraft ? 'draft-card' : ''}`}
          style={{ cursor: isEditMode ? 'pointer' : 'default' }}
          onClick={() => {
            if (isEditMode && onEditAssignment) {
              onEditAssignment(assign);
            }
          }}
        >
          {isEditMode && (
            <div className="card-edit-icon">
              <SquarePen size={12} />
            </div>
          )}
          <span className="shift-zone">
            <MapPin size={12} className="flex-shrink-0" />
            <span>{zone ? zone.name : t('manager.schedule.zoneGrid.entireCenter')}</span>
          </span>
          {assign.notes && (
            <span className="shift-notes" title={assign.notes}>
              {assign.notes}
            </span>
          )}
        </div>
      );
    });
  };

  const renderLeaveCards = (leaves: SolverUnavailableShift[], onlyApproved: boolean = true) => {
    return leaves
      .filter((l) => (onlyApproved ? l.status === 'A' : true))
      .map((lr: any, lIdx: number) => {
        const status = (lr.status || 'N').toUpperCase();
        let stateClass = 'leave-pending';
        let statusText = t('common.approveStatus.PENDING');
        let badgeClass = 'badge badge-warning';

        if (status === 'A' || status === 'APPROVED') {
          stateClass = 'leave-approved';
          statusText = t('common.approveStatus.APPROVED');
          badgeClass = 'badge badge-success';
        } else if (status === 'R' || status === 'REJECTED') {
          stateClass = 'leave-rejected';
          statusText = t('common.approveStatus.REJECTED');
          badgeClass = 'badge badge-danger';
        }

        const shiftDetail = lr.shiftId ? schedule.getShiftDetails(lr.shiftId) : null;

        return (
          <div
            key={lr.id || lIdx}
            className={`shift-card leave-card ${stateClass} align-items-start gap-1`}
            style={{ cursor: 'pointer' }}
            onClick={() => setSelectedLeave(lr)}
          >
            <span className="shift-card-title" style={{ fontSize: '0.7rem' }}>
              {t('manager.schedule.staffGrid.leavePrefix')}
              {lr.leaveKind === 'DAILY'
                ? t('manager.schedule.staffGrid.daily')
                : t('manager.schedule.staffGrid.shift')}
            </span>
            {shiftDetail && (
              <span className="shift-card-subtitle">
                (
                {shiftDetail.name ||
                  `${shiftDetail.startTime?.slice(0, 5)}-${shiftDetail.endTime?.slice(0, 5)}`}
                )
              </span>
            )}
            <span className={`${badgeClass} d-inline-flex align-items-center gap-1`}>
              <CheckCircle size={11} /> {statusText}
            </span>
          </div>
        );
      });
  };

  const renderDesiredShiftCards = (
    desiredShifts: SolverDesiredShift[],
    onlyApproved: boolean = true
  ) => {
    return desiredShifts
      .filter((s) => (onlyApproved ? s.status === 'A' : true))
      .map((desired) => {
        const dsStatus = (desired.status || 'N').toUpperCase();
        let stateClass = 'desired-pending';
        let badgeClass = 'badge badge-warning';
        let statusText = t('common.approveStatus.PENDING');

        if (dsStatus === 'A' || dsStatus === 'APPROVED') {
          stateClass = 'desired-approved';
          badgeClass = 'badge badge-success';
          statusText = t('common.approveStatus.APPROVED');
        } else if (dsStatus === 'R' || dsStatus === 'REJECTED') {
          stateClass = 'desired-rejected';
          badgeClass = 'badge badge-danger';
          statusText = t('common.approveStatus.REJECTED');
        }

        return (
          <div
            className={`shift-card desired-shift-card ${stateClass} align-items-start gap-1`}
            style={{ cursor: 'pointer' }}
            onClick={() => setSelectedDesired(desired)}
          >
            <span className="shift-zone" style={{ fontSize: '0.7rem' }}>
              {t('manager.schedule.staffGrid.warningDesired')}
            </span>
            <span className={`${badgeClass} d-inline-flex align-items-center gap-1`}>
              <CheckCircle size={11} /> {statusText}
            </span>
          </div>
        );
      });
  };

  const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  return (
    <div id="gridByStaff" className="sub-tab-pane active">
      {/* Filter and search bar */}
      <div
        className="staff-filter-bar mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2"
        style={{
          padding: '10px 16px',
          borderRadius: '12px',
          marginBottom: '1rem',
        }}
      >
        <div className="view-selector-wrapper d-flex align-items-center gap-3 flex-wrap">
          <span
            className="fw-bold"
            style={{
              color: 'var(--color-primary-text)',
              fontSize: '0.85rem',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}
          >
            {t('manager.schedule.staffGrid.filterLabel')}
          </span>
          <SegmentedControl
            name="staffGridFilter"
            options={[
              { value: 'all', label: t('common.status.all') },
              { value: 'scheduled', label: t('manager.schedule.staffGrid.hasAssignments') },
              { value: 'unscheduled', label: t('manager.schedule.staffGrid.noAssignments') },
            ]}
            value={filterValue}
            onChange={setFilterValue}
          />
        </div>
        <div className="search-input-wrapper">
          <Search className="search-icon" size={16} />
          <input
            type="text"
            placeholder={t('manager.schedule.staffGrid.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="schedule-grid-container">
        <table id="scheduleGrid" className="schedule-table">
          <thead>
            <tr>
              <th rowSpan={2} className="staff-header">
                {t('manager.schedule.tabs.staff')}
                {/* <span className="badge badge-primary"></span> */}
                <span className={`grid-metric-badge ml-2`}>
                  <Users size={10} />
                  {filteredStaffs.length}
                </span>
              </th>
              {week.daysOfWeek.map((day, idx) => {
                const dateStr = formatYMD(day);
                const isToday = dateStr === todayStr;
                return (
                  <th
                    key={idx}
                    className={`grid-header-day ${isToday ? 'is-today' : ''}`}
                    colSpan={sortedShifts.length || 1}
                  >
                    <div className="grid-header-day-inner">
                      <div className="grid-header-day-title">
                        {isToday && <span className="today-dot" title={t('common.today')} />}
                        <span>{t(`common.days.${dayKeys[idx]}`)}</span>
                      </div>
                      <div className="grid-header-day-date">{formatDate(dateStr).slice(0, 5)}</div>
                    </div>
                  </th>
                );
              })}
            </tr>
            <tr>
              {week.daysOfWeek.map((day, dayIdx) => {
                const dateStr = formatYMD(day);
                const isToday = dateStr === todayStr;
                return sortedShifts.length === 0 ? (
                  <th
                    key={`empty-${dayIdx}`}
                    className={`grid-header-shift is-day-end ${isToday ? 'is-today' : ''}`}
                  >
                    —
                  </th>
                ) : (
                  sortedShifts.map((shift, shiftIdx) => {
                    const isDayEnd = shiftIdx === sortedShifts.length - 1;
                    return (
                      <th
                        key={`shift-${dayIdx}-${shift.id}`}
                        className={`grid-header-shift ${isDayEnd ? 'is-day-end' : ''} ${isToday ? 'is-today' : ''}`}
                      >
                        {shift.name ||
                          `${shift.startTime?.slice(0, 5)}-${shift.endTime?.slice(0, 5)}`}
                      </th>
                    );
                  })
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filteredStaffs.length === 0 ? (
              <tr>
                <td
                  colSpan={1 + week.daysOfWeek.length * (sortedShifts.length || 1)}
                  className="text-center py-4 text-muted"
                >
                  {t('manager.schedule.staffGrid.emptySearch')}
                </td>
              </tr>
            ) : (
              filteredStaffs.map((staff) => {
                const fullName = staff.fullName || 'Unknown';
                const initials = fullName
                  .split(' ')
                  .map((n: string) => n[0])
                  .join('')
                  .toUpperCase()
                  .substring(0, 2);

                const weeklyHours = week.daysOfWeek.reduce((acc, day) => {
                  const dateStr = formatYMD(day);
                  const dayAssigns = schedule.getStaffDayShifts(staff.id || '', dateStr);
                  const dayMins = dayAssigns.reduce((mAcc: number, a: any) => {
                    const sh = schedule.getShiftDetails(a.shift?.id || a.shiftId);
                    if (!sh || !sh.startTime || !sh.endTime) return mAcc;
                    const s = timeToMinutes(sh.startTime);
                    let e = timeToMinutes(sh.endTime);
                    if (e <= s) e += 24 * 60;
                    return mAcc + (e - s);
                  }, 0);
                  return acc + dayMins / 60;
                }, 0);
                const formattedHours = Number.isInteger(weeklyHours)
                  ? weeklyHours
                  : weeklyHours.toFixed(1);

                return (
                  <tr key={staff.id}>
                    <td className="staff-cell">
                      <div className="staff-info-wrapper">
                        <div className="staff-avatar">{initials}</div>
                        <div className="staff-details">
                          <div className="staff-name" title={fullName}>
                            {fullName}
                          </div>
                          <div className="staff-code">({staff.code || `ID_${staff.id}`})</div>
                          <div className="staff-position">
                            •{' '}
                            {staff.position?.name ||
                              staff.positionName ||
                              t('manager.schedule.staffGrid.general')}
                          </div>
                          <div>
                            <span
                              className={`grid-metric-badge ${weeklyHours === 0 ? 'metric-muted' : ''}`}
                            >
                              <Clock size={10} />
                              {t('manager.schedule.staffGrid.hours', { hours: formattedHours })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    {week.daysOfWeek.map((day, dayIdx) => {
                      const dateStr = formatYMD(day);
                      const isToday = dateStr === todayStr;
                      const dayAssignments = schedule.getStaffDayShifts(staff.id || '', dateStr);

                      if (sortedShifts.length === 0) {
                        return (
                          <td
                            key={`empty-cell-${dayIdx}`}
                            className={`schedule-grid-cell is-day-end ${isToday ? 'is-today' : ''}`}
                          >
                            -
                          </td>
                        );
                      }

                      return sortedShifts.map((shift, shiftIdx) => {
                        const isDayEnd = shiftIdx === sortedShifts.length - 1;
                        const shiftAssignments = dayAssignments.filter(
                          (a: any) => String(a.shift?.id || a.shiftId) === String(shift.id)
                        );

                        // Leaves
                        const leaves = (staff.unavailableShifts || [])
                          // .filter((req) => req.status === 'A')
                          .filter((unavailable) => {
                            if (unavailable.leaveKind === 'DAILY') {
                              return (
                                unavailable.startDate &&
                                unavailable.endDate &&
                                dateStr >= unavailable.startDate &&
                                dateStr <= unavailable.endDate
                              );
                            } else if (unavailable.shiftDate === dateStr) {
                              return (
                                !unavailable.shiftId ||
                                String(unavailable.shiftId) === String(shift.id)
                              );
                            }
                            return false;
                          });

                        // Desired shift matching
                        const desiredShifts = (staff.desiredShifts || []).filter(
                          (ds) =>
                            String(ds.staffId) === String(staff.id) &&
                            ds.workDate === dateStr &&
                            String(ds.shiftId) === String(shift.id)
                        );

                        const hasAssignments = shiftAssignments.length > 0;
                        const isBusyNow = isStaffBusy(Number(staff.id), dateStr, shift);
                        const isLeaveNow = isStaffOnLeave(staff, dateStr, shift);
                        const showAddButton =
                          isEditMode && !hasAssignments && !isBusyNow && !isLeaveNow;

                        return (
                          <td
                            key={`cell-${dayIdx}-${shift.id}`}
                            className={`schedule-grid-cell ${isDayEnd ? 'is-day-end' : ''} ${isToday ? 'is-today' : ''}`}
                          >
                            <div className="cell-shifts justify-content-between">
                              <div className="d-flex flex-column gap-1">
                                {/* Render Assignments */}
                                {renderShiftAssignmentCards(shiftAssignments)}
                                {/* Render Desired Shifts */}
                                {renderDesiredShiftCards(desiredShifts)}
                                {/* Render Leaves */}
                                {renderLeaveCards(leaves)}
                              </div>

                              {/* Render Add Button */}
                              {showAddButton && (
                                <button
                                  type="button"
                                  className="btn-add-shift-grid"
                                  onClick={() =>
                                    onAddAssignment && onAddAssignment(staff, dateStr, shift)
                                  }
                                >
                                  <Plus size={11} />
                                  <span>{t('common.action.create')}</span>
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      });
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Leave Detail Modal */}
      {selectedLeave && (
        <LeaveRequestDetailModal
          leaveRequest={selectedLeave}
          schedule={schedule}
          onApprove={approveLeave}
          onReject={rejectLeave}
          onClose={() => setSelectedLeave(null)}
        />
      )}

      {/* Desired Shift Detail Modal */}
      {selectedDesired && (
        <DesiredShiftDetailModal
          desiredShift={selectedDesired}
          schedule={schedule}
          onClose={() => setSelectedDesired(null)}
          onApprove={approveDesired}
          onReject={rejectDesired}
        />
      )}
    </div>
  );
};

export default StaffScheduleGrid;
