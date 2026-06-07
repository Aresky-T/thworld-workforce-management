import React, { useState, useMemo } from 'react';
import { Search, Plus, X } from 'lucide-react';
import { formatDateVi, formatYMD } from '@/utils/dateHelper';
import type {
  WeekNavigation,
  ScheduleDataState,
  SolverZone,
  SolverShift,
} from '../../types/schedule.types';
import SegmentedControl from '@/components/common/SegmentedControl';
import { showConfirm } from '@/components/common/ConfirmModal';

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

  if (schedule.isScheduleLoading) {
    return <div className="text-center py-5 text-muted">Đang tải lịch trực chi nhánh...</div>;
  }

  return (
    <div id="gridByZone" className="sub-tab-pane active">
      {/* Filter and search bar */}
      <div
        className="staff-filter-bar mb-3 d-flex justify-content-between align-items-center"
        style={{
          background: 'rgba(255, 255, 255, 0.65)',
          padding: '10px 16px',
          borderRadius: '12px',
          border: '1px solid rgba(226, 232, 240, 0.8)',
          backdropFilter: 'blur(8px)',
          marginBottom: '1rem',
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
            Lọc khu vực:
          </span>
          <SegmentedControl
            name="zoneGridFilter"
            options={[
              { value: 'all', label: 'Tất cả khu vực' },
              { value: 'scheduled', label: 'Đã phân công' },
              { value: 'unscheduled', label: 'Chưa phân công' },
            ]}
            value={filterValue}
            onChange={setFilterValue}
          />
        </div>
        <div className="search-input-wrapper">
          <Search className="search-icon" size={16} />
          <input
            type="text"
            placeholder="Tìm kiếm khu vực..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="table-container" style={{ overflowX: 'auto' }}>
        <table id="scheduleGridZone" className="schedule-table">
          <thead>
            <tr>
              <th rowSpan={2} className="zone-header">
                Facility Zone
              </th>
              {week.daysOfWeek.map((day, idx) => (
                <th
                  key={idx}
                  className="grid-header-day"
                  colSpan={sortedShifts.length || 1}
                  style={{ textAlign: 'center' }}
                >
                  <div className="fw-bold">
                    {['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'][idx]}
                  </div>
                  <div
                    style={{ fontSize: '0.75rem', fontWeight: 500 }}
                    className="text-muted text-xs"
                  >
                    {formatDateVi(formatYMD(day)).slice(0, 5)}
                  </div>
                </th>
              ))}
            </tr>
            <tr>
              {week.daysOfWeek.map((_, dayIdx) =>
                sortedShifts.length === 0 ? (
                  <th key={`empty-${dayIdx}`} className="grid-header-shift">
                    —
                  </th>
                ) : (
                  sortedShifts.map((shift) => (
                    <th
                      key={`shift-${dayIdx}-${shift.id}`}
                      className="grid-header-shift"
                      style={{ fontSize: '0.7rem', fontWeight: 600 }}
                    >
                      {shift.name ||
                        `${shift.startTime?.slice(0, 5)}-${shift.endTime?.slice(0, 5)}`}
                    </th>
                  ))
                )
              )}
            </tr>
          </thead>
          <tbody>
            {/* Render Branch Level row first */}
            {shouldShowBranchRow && (
              <tr className="branch-row" style={{ background: 'rgba(255, 255, 255, 0.05)' }}>
                <td className="staff-cell">
                  <strong>Toàn trung tâm</strong>
                </td>
                {week.daysOfWeek.map((day, dayIdx) => {
                  const dateStr = formatYMD(day);
                  const branchAssignments = schedule.assignmentsList.filter(
                    (a: any) => !a.zone && !a.zoneId && a.workDate === dateStr
                  );

                  if (sortedShifts.length === 0) {
                    return <td key={`branch-empty-${dayIdx}`}>-</td>;
                  }

                  return sortedShifts.map((shift) => {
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

                    const showAddButton = isEditMode;

                    return (
                      <td
                        key={`branch-cell-${dayIdx}-${shift.id}`}
                        style={{
                          border: '1px solid rgba(226, 232, 240, 0.8)',
                          padding: '1rem',
                          verticalAlign: 'top',
                          minWidth: '95px',
                        }}
                      >
                        <div className="cell-shifts d-flex flex-column gap-1 h-100 justify-content-between">
                          <div className="d-flex flex-column gap-3">
                            {/* Render Branch Assignments */}
                            {shiftAssignments.map((assign: any, aIdx: number) => {
                              const staffObj = schedule.staffsCache.find(
                                (st: any) =>
                                  String(st.id) === String(assign.staff?.id || assign.staffId)
                              );
                              const isDraft = (assign.isNew || !assign.id) && isEditMode;

                              return (
                                <div
                                  key={assign.id || aIdx}
                                  className={`shift-card ${isDraft ? 'draft-card' : ''} ${!staffObj ? 'warning-card' : ''}`}
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => {
                                    if (isEditMode && onEditAssignment) {
                                      onEditAssignment(assign);
                                    }
                                  }}
                                >
                                  {isEditMode && (
                                    <div className="card-edit-icon">
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="10"
                                        height="10"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                      >
                                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                        <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                      </svg>
                                    </div>
                                  )}
                                  {staffObj ? (
                                    <>
                                      <span
                                        className="shift-time"
                                        style={{ fontSize: '0.75rem', fontWeight: 600 }}
                                      >
                                        {staffObj.code || staffObj.fullName}
                                      </span>
                                      {staffObj.position && (
                                        <span
                                          className="shift-position"
                                          style={{
                                            fontSize: '0.65rem',
                                            display: 'block',
                                            opacity: 0.8,
                                          }}
                                        >
                                          [{staffObj.position.name}]
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      <span
                                        className="shift-time text-danger"
                                        style={{ fontSize: '0.75rem', fontWeight: 600 }}
                                      >
                                        Thiếu nhân sự
                                      </span>
                                      {assign.requirement && (
                                        <span
                                          className="shift-position text-danger"
                                          style={{
                                            fontSize: '0.65rem',
                                            display: 'block',
                                            opacity: 0.8,
                                          }}
                                        >
                                          [{assign.requirement.positionName || 'Yêu cầu'}]
                                        </span>
                                      )}
                                    </>
                                  )}
                                  {assign.notes && (
                                    <span
                                      className="shift-notes"
                                      style={{
                                        fontSize: '0.62rem',
                                        display: 'block',
                                        opacity: 0.7,
                                        fontStyle: 'italic',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        maxWidth: '75px',
                                      }}
                                      title={assign.notes}
                                    >
                                      {assign.notes}
                                    </span>
                                  )}
                                </div>
                              );
                            })}

                            {/* Render Pending Desired Shifts */}
                            {pendingDesiredBranch.map((ds: any, dsIdx: number) => {
                              const staffObj = schedule.staffsCache.find(
                                (s) => String(s.id) === String(ds.staffId)
                              );
                              if (!staffObj) return null;
                              return (
                                <div
                                  key={ds.id || dsIdx}
                                  className="shift-card desired-shift-card"
                                  style={{ borderLeft: '3px solid #f59e0b', cursor: 'pointer' }}
                                  onClick={() => setSelectedDesired(ds)}
                                >
                                  <span
                                    className="shift-time"
                                    style={{
                                      color: '#d97706',
                                      fontWeight: 'bold',
                                      fontSize: '0.7rem',
                                    }}
                                  >
                                    Mong muốn
                                  </span>
                                  <span
                                    className="shift-zone"
                                    style={{
                                      color: '#d97706',
                                      fontSize: '0.65rem',
                                      display: 'block',
                                      fontWeight: 500,
                                    }}
                                  >
                                    Pending: {staffObj.fullName}
                                  </span>
                                </div>
                              );
                            })}

                            {/* Render Add Button */}
                            {showAddButton && (
                              <button
                                type="button"
                                className="btn-add-shift-grid"
                                onClick={() =>
                                  onAddAssignment && onAddAssignment(null, dateStr, shift)
                                }
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  width: '100%',
                                  padding: '2px 4px',
                                  background: 'rgba(79, 70, 229, 0.06)',
                                  color: '#4f46e5',
                                  border: '1px dashed rgba(79, 70, 229, 0.3)',
                                  borderRadius: '8px',
                                  fontSize: '0.65rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                <Plus size={8} style={{ marginRight: '2px' }} />
                                Thêm
                              </button>
                            )}
                          </div>
                        </div>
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
                  Không tìm thấy khu vực phù hợp hoặc chưa có khu vực nào tại chi nhánh.
                </td>
              </tr>
            ) : (
              filteredZones.map((zone: any) => {
                return (
                  <tr key={zone.id}>
                    <td className="staff-cell">
                      <div className="fw-bold" style={{ fontSize: '0.85rem' }}>
                        {zone.name}
                      </div>
                      <div className="text-muted text-xs" style={{ fontSize: '0.7rem' }}>
                        {zone.code}
                      </div>
                    </td>
                    {week.daysOfWeek.map((day, dayIdx) => {
                      const dateStr = formatYMD(day);
                      const zoneAssignments = schedule.assignmentsList.filter(
                        (a: any) => a.zoneId === zone.id || (a.zone && a.zone.id === zone.id)
                      );
                      const dayAssignments = zoneAssignments.filter(
                        (a: any) => a.workDate === dateStr
                      );

                      if (sortedShifts.length === 0) {
                        return <td key={`zone-empty-${zone.id}-${dayIdx}`}>-</td>;
                      }

                      return sortedShifts.map((shift) => {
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

                        const showAddButton = isEditMode;

                        return (
                          <td
                            key={`cell-${zone.id}-${dayIdx}-${shift.id}`}
                            style={{
                              border: '1px solid rgba(226, 232, 240, 0.8)',
                              padding: '1rem',
                              verticalAlign: 'top',
                              minWidth: '95px',
                              background: 'rgba(255,255,255,0.01)',
                            }}
                          >
                            <div className="cell-shifts d-flex flex-column gap-1 h-100 justify-content-between">
                              <div className="d-flex flex-column justify-content-center gap-3">
                                {/* Render Zone Assignments */}
                                {shiftAssignments.map((assign: any, aIdx: number) => {
                                  const staffObj = schedule.staffsCache.find(
                                    (st: any) =>
                                      String(st.id) === String(assign.staff?.id || assign.staffId)
                                  );
                                  const isDraft = (assign.isNew || !assign.id) && isEditMode;

                                  return (
                                    <div
                                      key={assign.id || aIdx}
                                      className={`shift-card ${isDraft ? 'draft-card' : ''} ${!staffObj ? 'warning-card' : ''}`}
                                      style={{ cursor: 'pointer' }}
                                      onClick={() => {
                                        if (isEditMode && onEditAssignment) {
                                          onEditAssignment(assign);
                                        }
                                      }}
                                    >
                                      {isEditMode && (
                                        <div className="card-edit-icon">
                                          <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="10"
                                            height="10"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.5"
                                          >
                                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                            <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                          </svg>
                                        </div>
                                      )}
                                      {staffObj ? (
                                        <>
                                          <span
                                            className="shift-time"
                                            style={{ fontSize: '0.75rem', fontWeight: 600 }}
                                          >
                                            {staffObj.code || staffObj.fullName}
                                          </span>
                                          {staffObj.position && (
                                            <span
                                              className="shift-position"
                                              style={{
                                                fontSize: '0.65rem',
                                                display: 'block',
                                                opacity: 0.8,
                                              }}
                                            >
                                              [{staffObj.position.name}]
                                            </span>
                                          )}
                                        </>
                                      ) : (
                                        <>
                                          <span
                                            className="shift-time text-danger"
                                            style={{ fontSize: '0.75rem', fontWeight: 600 }}
                                          >
                                            Thiếu nhân sự
                                          </span>
                                          {assign.requirement && (
                                            <span
                                              className="shift-position text-danger"
                                              style={{
                                                fontSize: '0.65rem',
                                                display: 'block',
                                                opacity: 0.8,
                                              }}
                                            >
                                              [{assign.requirement.positionName || 'Yêu cầu'}]
                                            </span>
                                          )}
                                        </>
                                      )}
                                      {assign.notes && (
                                        <span
                                          className="shift-notes"
                                          style={{
                                            fontSize: '0.62rem',
                                            display: 'block',
                                            opacity: 0.7,
                                            fontStyle: 'italic',
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            maxWidth: '75px',
                                          }}
                                          title={assign.notes}
                                        >
                                          {assign.notes}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}

                                {/* Render Pending Desired Shifts */}
                                {pendingDesiredZone.map((ds: any, dsIdx: number) => {
                                  const staffObj = schedule.staffsCache.find(
                                    (s) => String(s.id) === String(ds.staffId)
                                  );
                                  if (!staffObj) return null;
                                  return (
                                    <div
                                      key={ds.id || dsIdx}
                                      className="shift-card desired-shift-card"
                                      style={{ borderLeft: '3px solid #f59e0b', cursor: 'pointer' }}
                                      onClick={() => setSelectedDesired(ds)}
                                    >
                                      <span
                                        className="shift-time"
                                        style={{
                                          color: '#d97706',
                                          fontWeight: 'bold',
                                          fontSize: '0.7rem',
                                        }}
                                      >
                                        Mong muốn
                                      </span>
                                      <span
                                        className="shift-zone"
                                        style={{
                                          color: '#d97706',
                                          fontSize: '0.65rem',
                                          display: 'block',
                                          fontWeight: 500,
                                        }}
                                      >
                                        Pending: {staffObj.fullName}
                                      </span>
                                    </div>
                                  );
                                })}

                                {/* Render Add Button */}
                                {showAddButton && (
                                  <button
                                    type="button"
                                    className="btn-add-shift-grid"
                                    onClick={() =>
                                      onAddAssignment && onAddAssignment(zone, dateStr, shift)
                                    }
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      width: '100%',
                                      padding: '2px 4px',
                                      background: 'rgba(79, 70, 229, 0.06)',
                                      color: '#4f46e5',
                                      border: '1px dashed rgba(79, 70, 229, 0.3)',
                                      borderRadius: '8px',
                                      fontSize: '0.65rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Plus size={8} style={{ marginRight: '2px' }} />
                                    Thêm
                                  </button>
                                )}
                              </div>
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

      {/* Desired Shift Detail Modal */}
      {selectedDesired && (
        <div className="modal-overlay show" onClick={() => setSelectedDesired(null)}>
          <div
            className="modal-container"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '500px', width: '90%' }}
          >
            <div className="modal-header">
              <h2>Chi tiết Ca làm Mong muốn</h2>
              <button className="close-modal" onClick={() => setSelectedDesired(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div
                className="leave-detail-card glass-panel p-3 mb-4"
                style={{
                  background: 'rgba(255, 255, 255, 0.4)',
                  borderRadius: '12px',
                  border: '1px solid rgba(226, 232, 240, 0.8)',
                }}
              >
                {(() => {
                  const staffObj = schedule.staffsCache.find(
                    (s) => String(s.id) === String(selectedDesired.staffId)
                  );
                  const shiftDetail = selectedDesired.shiftId
                    ? schedule.getShiftDetails(selectedDesired.shiftId)
                    : null;
                  const isPending =
                    selectedDesired.approveStatus === 'N' ||
                    selectedDesired.approveStatus === 'PENDING';
                  return (
                    <>
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <div
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            background: '#fbbf24',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 'bold',
                          }}
                        >
                          {staffObj?.fullName?.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h3
                            className="mb-0 fw-bold"
                            style={{ fontSize: '1rem', color: '#1e1b4b' }}
                          >
                            {staffObj?.fullName || 'Nhân viên'}
                          </h3>
                          <small className="text-muted">Mã: {staffObj?.code || 'N/A'}</small>
                        </div>
                      </div>
                      <hr style={{ borderColor: '#e2e8f0', margin: '10px 0' }} />
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '10px',
                          fontSize: '0.85rem',
                        }}
                      >
                        <div>
                          <span className="text-muted d-block text-xs uppercase">
                            Ca làm đăng ký
                          </span>
                          <strong>
                            {shiftDetail
                              ? `${shiftDetail.name} (${shiftDetail.startTime?.slice(0, 5)}-${shiftDetail.endTime?.slice(0, 5)})`
                              : `Ca ID: ${selectedDesired.shiftId}`}
                          </strong>
                        </div>
                        <div>
                          <span className="text-muted d-block text-xs uppercase">Ngày trực</span>
                          <strong>
                            {selectedDesired.workDate
                              ? new Date(selectedDesired.workDate).toLocaleDateString('vi-VN')
                              : ''}
                          </strong>
                        </div>
                      </div>
                      <div className="mt-3">
                        <span className="text-muted text-xs uppercase">Lý do đăng ký</span>
                        <div
                          style={{
                            background: '#f8fafc',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            fontStyle: 'italic',
                            color: '#475569',
                            border: '1px solid #e2e8f0',
                            marginTop: '4px',
                          }}
                        >
                          {selectedDesired.reason || 'Không ghi lý do.'}
                        </div>
                      </div>
                      <div className="mt-3">
                        <span className="text-muted text-xs mr-2">Trạng thái:</span>
                        <span
                          className={`badge ${selectedDesired.approveStatus === 'A' ? 'badge-success' : selectedDesired.approveStatus === 'R' ? 'badge-danger' : 'badge-warning'}`}
                        >
                          {selectedDesired.approveStatus === 'A'
                            ? 'Đã duyệt'
                            : selectedDesired.approveStatus === 'R'
                              ? 'Từ chối'
                              : 'Chờ duyệt'}
                        </span>
                      </div>
                      {isPending && (approveDesired || rejectDesired) && (
                        <div className="d-flex gap-2 mt-4 pt-3 border-top">
                          <button
                            type="button"
                            className="btn btn-success flex-1"
                            onClick={async () => {
                              const conf = await showConfirm(
                                `Phê duyệt đăng ký ca làm của ${staffObj?.fullName || 'nhân viên'}?`
                              );
                              if (conf && approveDesired) {
                                approveDesired(selectedDesired.id);
                                setSelectedDesired(null);
                              }
                            }}
                          >
                            Phê duyệt
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger flex-1"
                            onClick={async () => {
                              const conf = await showConfirm(
                                `Từ chối đăng ký ca làm của ${staffObj?.fullName || 'nhân viên'}?`
                              );
                              if (conf && rejectDesired) {
                                rejectDesired(selectedDesired.id);
                                setSelectedDesired(null);
                              }
                            }}
                          >
                            Từ chối
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ZoneScheduleGrid;
