import React, { useState, useMemo } from 'react';
import { Search, Plus, SquarePen, Building2, MapPin, AlertCircle, Users } from 'lucide-react';
import { formatDate, formatYMD } from '@/utils/dateHelper';
import { useTranslation } from 'react-i18next';
import type {
  WeekNavigation,
  ScheduleDataState,
  SolverZone,
  SolverShift,
} from '../../types/schedule.types';
import SegmentedControl from '@/components/common/SegmentedControl';
import DesiredShiftDetailModal from './DesiredShiftDetailModal';

interface ZoneScheduleGridProps {
  week: WeekNavigation;
  schedule: ScheduleDataState;
  desiredShifts?: any[];
  isEditMode?: boolean;
  onEditAssignment?: (assignment: any) => void;
  onAddAssignment?: (zone: SolverZone | null, dateStr: string, shift?: SolverShift) => void;
  approveDesired?: (id: string) => void;
  rejectDesired?: (id: string) => void;
}

export const ZoneScheduleGrid: React.FC<ZoneScheduleGridProps> = ({
  week,
  schedule,
  desiredShifts = [],
  isEditMode = false,
  onEditAssignment,
  onAddAssignment,
  approveDesired,
  rejectDesired,
}) => {
  const { t } = useTranslation();
  const [filterValue, setFilterValue] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal for desired shifts details
  const [selectedDesired, setSelectedDesired] = useState<any>(null);

  const sortedShifts = useMemo(() => {
    return [...(schedule.scheduleData?.shifts || [])].sort((a, b) => {
      if (!a.startTime) return -1;
      if (!b.startTime) return 1;
      return a.startTime.localeCompare(b.startTime);
    });
  }, [schedule.scheduleData?.shifts]);

  const filteredZones = useMemo(() => {
    return schedule.zonesCache.filter((zone) => {
      const matchesSearch =
        zone.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        zone.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(zone.id).includes(searchQuery);

      if (!matchesSearch) return false;

      if (filterValue === 'all') return true;

      const hasScheduledAssignment = week.daysOfWeek.some((day) => {
        const dateStr = formatYMD(day);
        const zoneAssignments = schedule.assignmentsList.filter(
          (a: any) =>
            (String(a.zoneId) === String(zone.id) ||
              (a.zone && String(a.zone.id) === String(zone.id))) &&
            a.workDate === dateStr
        );
        return zoneAssignments.some((a: any) => a.staff || a.staffId);
      });

      const hasUnassignedAssignment = week.daysOfWeek.some((day) => {
        const dateStr = formatYMD(day);
        const zoneAssignments = schedule.assignmentsList.filter(
          (a: any) =>
            (String(a.zoneId) === String(zone.id) ||
              (a.zone && String(a.zone.id) === String(zone.id))) &&
            a.workDate === dateStr
        );
        return zoneAssignments.some((a: any) => !a.staff && !a.staffId);
      });

      if (filterValue === 'scheduled') return hasScheduledAssignment;
      if (filterValue === 'unscheduled') return hasUnassignedAssignment;

      return true;
    });
  }, [filterValue, searchQuery, week.daysOfWeek, schedule]);

  const branchHasScheduled = useMemo(() => {
    return week.daysOfWeek.some((day) => {
      const dateStr = formatYMD(day);
      const branchAssignments = schedule.assignmentsList.filter(
        (a: any) => !a.zone && !a.zoneId && a.workDate === dateStr
      );
      return branchAssignments.some((a: any) => a.staff || a.staffId);
    });
  }, [week.daysOfWeek, schedule.assignmentsList]);

  const branchHasUnassigned = useMemo(() => {
    return week.daysOfWeek.some((day) => {
      const dateStr = formatYMD(day);
      const branchAssignments = schedule.assignmentsList.filter(
        (a: any) => !a.zone && !a.zoneId && a.workDate === dateStr
      );
      return branchAssignments.some((a: any) => !a.staff && !a.staffId);
    });
  }, [week.daysOfWeek, schedule.assignmentsList]);

  const shouldShowBranchRow = useMemo(() => {
    if (filterValue === 'all') return true;
    if (filterValue === 'scheduled') return branchHasScheduled;
    if (filterValue === 'unscheduled') return branchHasUnassigned;
    return true;
  }, [filterValue, branchHasScheduled, branchHasUnassigned]);

  const todayStr = formatYMD(new Date());
  const weekDateSet = useMemo(
    () => new Set(week.daysOfWeek.map((d) => formatYMD(d))),
    [week.daysOfWeek]
  );

  const branchMetrics = useMemo(() => {
    const branchAssigns = schedule.assignmentsList.filter(
      (a: any) => !a.zone && !a.zoneId && weekDateSet.has(a.workDate)
    );
    const assigned = branchAssigns.filter((a: any) => a.staff || a.staffId).length;
    const missing = branchAssigns.filter((a: any) => !a.staff && !a.staffId).length;
    return { assigned, missing };
  }, [schedule.assignmentsList, weekDateSet]);

  if (schedule.isScheduleLoading) {
    return (
      <div className="text-center py-5 text-muted">
        {t('manager.schedule.zoneGrid.loadingBranchSchedule')}
      </div>
    );
  }

  const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  const renderZoneCellContent = (
    shiftAssignments: any[],
    pendingDesiredList: any[],
    zoneOrNull: SolverZone | null,
    dateStr: string,
    shift: SolverShift
  ) => {
    return (
      <div className="cell-shifts justify-content-between">
        <div className="d-flex flex-column gap-1">
          {/* Render Assignments */}
          {shiftAssignments.map((assign: any, aIdx: number) => {
            const staffObj = schedule.staffsCache.find(
              (st: any) => String(st.id) === String(assign.staff?.id || assign.staffId)
            );
            const isDraft = (assign.isNew || !assign.id) && isEditMode;

            return (
              <div
                key={assign.id || aIdx}
                className={`shift-card ${isDraft ? 'draft-card' : ''} ${!staffObj ? 'warning-card' : ''}`}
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
                {staffObj ? (
                  <>
                    <span className="shift-card-title">{staffObj.code || staffObj.fullName}</span>
                    {staffObj.position && (
                      <span className="shift-card-subtitle">[{staffObj.position.name}]</span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="shift-card-title">
                      <AlertCircle size={12} className="flex-shrink-0" />
                      <span>{t('manager.schedule.zoneGrid.missingStaffLabel')}</span>
                    </span>
                    {assign.requirement && (
                      <span className="shift-card-subtitle">
                        [
                        {assign.requirement.positionName ||
                          t('manager.schedule.zoneGrid.requirement')}
                        ]
                      </span>
                    )}
                  </>
                )}
                {assign.notes && (
                  <span className="shift-notes" title={assign.notes}>
                    {assign.notes}
                  </span>
                )}
              </div>
            );
          })}

          {/* Render Pending Desired Shifts */}
          {pendingDesiredList.map((ds: any, dsIdx: number) => {
            const staffObj = schedule.staffsCache.find((s) => String(s.id) === String(ds.staffId));
            if (!staffObj) return null;
            return (
              <div
                key={ds.id || dsIdx}
                className="shift-card desired-shift-card desired-pending"
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedDesired(ds)}
              >
                <span className="shift-zone" style={{ fontSize: '0.7rem' }}>
                  {t('manager.schedule.zoneGrid.desired')}
                </span>
                <span className="shift-card-subtitle">
                  {t('manager.schedule.zoneGrid.pendingWithStaff', {
                    name: staffObj.fullName,
                  })}
                </span>
              </div>
            );
          })}
        </div>

        {/* Render Add Button */}
        {isEditMode && (
          <button
            type="button"
            className="btn-add-shift-grid"
            onClick={() => onAddAssignment && onAddAssignment(zoneOrNull, dateStr, shift)}
          >
            <Plus size={11} />
            <span>{t('common.action.create')}</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div id="gridByZone" className="sub-tab-pane active">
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
            {t('manager.schedule.zoneGrid.filterLabel')}
          </span>
          <SegmentedControl
            name="zoneGridFilter"
            options={[
              { value: 'all', label: t('manager.schedule.zoneGrid.filterAll') },
              { value: 'scheduled', label: t('manager.schedule.zoneGrid.filterScheduled') },
              { value: 'unscheduled', label: t('manager.schedule.zoneGrid.filterUnscheduled') },
            ]}
            value={filterValue}
            onChange={setFilterValue}
          />
        </div>
        <div className="search-input-wrapper">
          <Search className="search-icon" size={16} />
          <input
            type="text"
            placeholder={t('manager.schedule.zoneGrid.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="schedule-grid-container">
        <table id="scheduleGridZone" className="schedule-table">
          <thead>
            <tr>
              <th rowSpan={2} className="zone-header">
                {t('manager.schedule.zoneGrid.zoneHeader')}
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
            {/* Render Branch Level row first */}
            {shouldShowBranchRow && (
              <tr className="branch-row">
                <td className="staff-cell">
                  <div className="staff-info-wrapper">
                    <div className="staff-avatar branch-avatar">
                      <Building2 size={16} />
                    </div>
                    <div className="staff-details">
                      <div className="staff-name">
                        {t('manager.schedule.zoneGrid.entireCenter')}
                      </div>
                      <div className="staff-meta-inline">
                        <span
                          className={`grid-metric-badge ${branchMetrics.assigned === 0 ? 'metric-muted' : ''}`}
                        >
                          <Users size={10} />
                          {branchMetrics.assigned}
                        </span>
                        {branchMetrics.missing > 0 && (
                          <span className="grid-metric-badge metric-warning">
                            <AlertCircle size={10} />
                            {t('manager.schedule.zoneGrid.missingStaff', {
                              count: branchMetrics.missing,
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                {week.daysOfWeek.map((day, dayIdx) => {
                  const dateStr = formatYMD(day);
                  const isToday = dateStr === todayStr;
                  const branchAssignments = schedule.assignmentsList.filter(
                    (a: any) => !a.zone && !a.zoneId && a.workDate === dateStr
                  );

                  if (sortedShifts.length === 0) {
                    return (
                      <td
                        key={`branch-empty-${dayIdx}`}
                        className={`schedule-grid-cell is-day-end ${isToday ? 'is-today' : ''}`}
                      >
                        -
                      </td>
                    );
                  }

                  return sortedShifts.map((shift, shiftIdx) => {
                    const isDayEnd = shiftIdx === sortedShifts.length - 1;
                    let shiftAssignments = branchAssignments.filter(
                      (a: any) => String(a.shift?.id || a.shiftId) === String(shift.id)
                    );
                    if (filterValue === 'unscheduled') {
                      shiftAssignments = shiftAssignments.filter(
                        (a: any) => !a.staff && !a.staffId
                      );
                    } else if (filterValue === 'scheduled') {
                      shiftAssignments = shiftAssignments.filter((a: any) => a.staff || a.staffId);
                    }

                    // Pending desired shifts for branch level
                    let pendingDesiredBranch = desiredShifts.filter(
                      (ds: any) =>
                        ds.workDate === dateStr &&
                        String(ds.shiftId) === String(shift.id) &&
                        String(ds.approveStatus).toUpperCase() === 'N' &&
                        (!ds.zoneId || String(ds.zoneId) === 'BRANCH_LEVEL')
                    );
                    if (filterValue === 'scheduled') {
                      pendingDesiredBranch = [];
                    } else if (filterValue === 'unscheduled' && shiftAssignments.length === 0) {
                      pendingDesiredBranch = [];
                    }

                    return (
                      <td
                        key={`branch-cell-${dayIdx}-${shift.id}`}
                        className={`schedule-grid-cell ${isDayEnd ? 'is-day-end' : ''} ${isToday ? 'is-today' : ''}`}
                      >
                        {renderZoneCellContent(
                          shiftAssignments,
                          pendingDesiredBranch,
                          null,
                          dateStr,
                          shift
                        )}
                      </td>
                    );
                  });
                })}
              </tr>
            )}

            {/* Render Zone rows */}
            {filteredZones.length === 0 ? (
              <tr>
                <td
                  colSpan={1 + week.daysOfWeek.length * (sortedShifts.length || 1)}
                  className="text-center py-4 text-muted"
                >
                  {t('manager.schedule.zoneGrid.emptySearch')}
                </td>
              </tr>
            ) : (
              filteredZones.map((zone: any) => {
                const zoneWeekAssignments = schedule.assignmentsList.filter(
                  (a: any) =>
                    (String(a.zoneId) === String(zone.id) ||
                      (a.zone && String(a.zone.id) === String(zone.id))) &&
                    weekDateSet.has(a.workDate)
                );
                const assignedCount = zoneWeekAssignments.filter(
                  (a: any) => a.staff || a.staffId
                ).length;
                const missingCount = zoneWeekAssignments.filter(
                  (a: any) => !a.staff && !a.staffId
                ).length;

                return (
                  <tr key={zone.id}>
                    <td className="staff-cell">
                      <div className="staff-info-wrapper">
                        <div className="staff-avatar zone-avatar">
                          <MapPin size={16} />
                        </div>
                        <div className="staff-details">
                          <div className="staff-name" title={zone.name}>
                            {zone.name}
                          </div>
                          <div className="staff-meta-inline">
                            <span className="staff-code">({zone.code})</span>
                          </div>
                          <div className="staff-meta-inline">
                            <span
                              className={`grid-metric-badge ${assignedCount === 0 ? 'metric-muted' : ''}`}
                            >
                              <Users size={10} />
                              {assignedCount}
                            </span>
                            {missingCount > 0 && (
                              <span className="grid-metric-badge metric-warning">
                                <AlertCircle size={10} />
                                {t('manager.schedule.zoneGrid.missingStaff', {
                                  count: missingCount,
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    {week.daysOfWeek.map((day, dayIdx) => {
                      const dateStr = formatYMD(day);
                      const isToday = dateStr === todayStr;
                      const dayAssignments = zoneWeekAssignments.filter(
                        (a: any) => a.workDate === dateStr
                      );

                      if (sortedShifts.length === 0) {
                        return (
                          <td
                            key={`zone-empty-${zone.id}-${dayIdx}`}
                            className={`schedule-grid-cell is-day-end ${isToday ? 'is-today' : ''}`}
                          >
                            -
                          </td>
                        );
                      }

                      return sortedShifts.map((shift, shiftIdx) => {
                        const isDayEnd = shiftIdx === sortedShifts.length - 1;
                        let shiftAssignments = dayAssignments.filter(
                          (a: any) => String(a.shift?.id || a.shiftId) === String(shift.id)
                        );
                        if (filterValue === 'unscheduled') {
                          shiftAssignments = shiftAssignments.filter(
                            (a: any) => !a.staff && !a.staffId
                          );
                        } else if (filterValue === 'scheduled') {
                          shiftAssignments = shiftAssignments.filter(
                            (a: any) => a.staff || a.staffId
                          );
                        }

                        // Pending desired shifts for this zone
                        let pendingDesiredZone = desiredShifts.filter(
                          (ds: any) =>
                            ds.workDate === dateStr &&
                            String(ds.shiftId) === String(shift.id) &&
                            String(ds.approveStatus).toUpperCase() === 'N' &&
                            String(ds.zoneId) === String(zone.id)
                        );
                        if (filterValue === 'scheduled') {
                          pendingDesiredZone = [];
                        } else if (filterValue === 'unscheduled' && shiftAssignments.length === 0) {
                          pendingDesiredZone = [];
                        }

                        return (
                          <td
                            key={`cell-${zone.id}-${dayIdx}-${shift.id}`}
                            className={`schedule-grid-cell ${isDayEnd ? 'is-day-end' : ''} ${isToday ? 'is-today' : ''}`}
                          >
                            {renderZoneCellContent(
                              shiftAssignments,
                              pendingDesiredZone,
                              zone,
                              dateStr,
                              shift
                            )}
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

      {/* Desired Shift Detail Modal */}
      <DesiredShiftDetailModal
        schedule={schedule}
        desiredShift={selectedDesired}
        onClose={() => setSelectedDesired(null)}
        onApprove={() => approveDesired && approveDesired(selectedDesired.id)}
        onReject={() => rejectDesired && rejectDesired(selectedDesired.id)}
      />
    </div>
  );
};

export default ZoneScheduleGrid;
