import React, { useState, useMemo } from 'react';
import { Search, Plus, MapPin } from 'lucide-react';
import { formatDateVi, formatYMD } from '@/utils/dateHelper';
import type {
  WeekNavigation,
  ScheduleDataState,
  SolverStaff,
  SolverShift,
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
  desiredShifts = [],
  isEditMode = false,
  onEditAssignment,
  onAddAssignment,
  approveLeave,
  rejectLeave,
  approveDesired,
  rejectDesired,
}) => {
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
    return <div className="text-center py-5 text-muted">Đang tải lịch trực chi nhánh...</div>;
  }

  return (
    <div id="gridByStaff" className="sub-tab-pane active">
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
            Lọc nhân viên:
          </span>
          <SegmentedControl
            name="staffGridFilter"
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'scheduled', label: 'Đã có ca' },
              { value: 'unscheduled', label: 'Chưa có ca' },
            ]}
            value={filterValue}
            onChange={setFilterValue}
          />
        </div>
        <div className="search-input-wrapper">
          <Search className="search-icon" size={16} />
          <input
            type="text"
            placeholder="Tìm kiếm nhân viên..."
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
                Nhân viên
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
            {filteredStaffs.length === 0 ? (
              <tr>
                <td
                  colSpan={1 + week.daysOfWeek.length * (sortedShifts.length || 1)}
                  className="text-center py-4 text-muted"
                >
                  Không tìm thấy nhân viên phù hợp hoặc chưa có nhân viên tại chi nhánh.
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
                            {staff.position?.name || staff.positionName || 'Chung'}
                          </div>
                        </div>
                      </div>
                    </td>
                    {week.daysOfWeek.map((day, dayIdx) => {
                      const dateStr = formatYMD(day);
                      const dayAssignments = schedule.getStaffDayShifts(staff.id || '', dateStr);

                      if (sortedShifts.length === 0) {
                        return <td key={`empty-cell-${dayIdx}`}>-</td>;
                      }

                      return sortedShifts.map((shift) => {
                        const shiftAssignments = dayAssignments.filter(
                          (a: any) => String(a.shift?.id || a.shiftId) === String(shift.id)
                        );

                        // Leaves
                        const leaves = (staff.unavailableShifts || [])
                          // .filter(req => req.status === 'A')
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
                        const desired = desiredShifts.find(
                          (ds) =>
                            String(ds.staffId) === String(staff.id) &&
                            ds.workDate === dateStr &&
                            String(ds.shiftId) === String(shift.id)
                        );

                        const hasAssignments = shiftAssignments.length > 0;
                        const isBusyNow = isStaffBusy(Number(staff.id), dateStr, shift);
                        const isLeaveNow = isStaffOnLeave(staff, dateStr, shift);
                        const showAddButton =
                          isEditMode &&
                          !hasAssignments &&
                          !isBusyNow &&
                          !isLeaveNow &&
                          !(
                            desired &&
                            (desired.approveStatus === 'A' || desired.approveStatus === 'APPROVED')
                          );

                        return (
                          <td
                            key={`cell-${dayIdx}-${shift.id}`}
                            style={{
                              border: '1px solid rgba(226, 232, 240, 0.8)',
                              padding: '1.5rem',
                              verticalAlign: 'top',
                              minWidth: '95px',
                              background: 'rgba(255,255,255,0.01)',
                            }}
                          >
                            <div className="cell-shifts d-flex flex-column gap-1 h-100 justify-content-between">
                              <div className="d-flex flex-column gap-1">
                                {/* Render Assignments */}
                                {shiftAssignments.map((assign: any, aIdx: number) => {
                                  const zone = schedule.getZoneDetails(
                                    assign.zone?.id || assign.zoneId
                                  );
                                  const isDraft = (assign.isNew || !assign.id) && isEditMode;
                                  return (
                                    <div
                                      key={assign.id || aIdx}
                                      className={`shift-card ${isDraft ? 'draft-card' : ''}`}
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
                                      <span
                                        className="shift-zone"
                                        style={{
                                          display: 'inline-block',
                                          fontSize: '0.75rem',
                                          fontWeight: 600,
                                          verticalAlign: 'middle',
                                        }}
                                      >
                                        <MapPin size={12} /> {zone ? zone.name : 'Toàn trung tâm'}
                                      </span>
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

                                {/* Render Desired Shifts */}
                                {!hasAssignments &&
                                  desired &&
                                  (() => {
                                    const dsStatus = (desired.approveStatus || 'N').toUpperCase();
                                    let color = '#f59e0b';
                                    let statusText = 'Chờ duyệt';
                                    if (dsStatus === 'A' || dsStatus === 'APPROVED') {
                                      color = '#10b981';
                                      statusText = 'Đã duyệt';
                                    } else if (dsStatus === 'R' || dsStatus === 'REJECTED') {
                                      color = '#94a3b8';
                                      statusText = 'Bị từ chối';
                                    }
                                    return (
                                      <div
                                        className="shift-card desired-shift-card"
                                        style={{
                                          borderLeft: `3px solid ${color}`,
                                          cursor: 'pointer',
                                        }}
                                        onClick={() => setSelectedDesired(desired)}
                                      >
                                        <span
                                          className="shift-time"
                                          style={{ color, fontWeight: 'bold', fontSize: '0.7rem' }}
                                        >
                                          Mong muốn
                                        </span>
                                        <span
                                          className="shift-zone"
                                          style={{ color, fontSize: '0.6rem', display: 'block' }}
                                        >
                                          {statusText}
                                        </span>
                                      </div>
                                    );
                                  })()}

                                {/* Render Leaves */}
                                {leaves.map((unavailable: any, lIdx: number) => {
                                  const status = (unavailable.status || 'N').toUpperCase();
                                  let color = '#f59e0b';
                                  if (status === 'R' || status === 'REJECTED') color = '#94a3b8';
                                  else if (status === 'A' || status === 'APPROVED')
                                    color = '#ef4444';

                                  return (
                                    <div
                                      key={unavailable.id || lIdx}
                                      className="shift-card leave-card"
                                      style={{
                                        borderLeft: `3px solid ${color}`,
                                        cursor: 'pointer',
                                        opacity: status === 'R' ? 0.65 : 1,
                                      }}
                                      onClick={() => setSelectedLeave(unavailable)}
                                    >
                                      <span className="shift-time" style={{ fontSize: '0.7rem' }}>
                                        Nghỉ: {unavailable.leaveKind === 'DAILY' ? 'Ngày' : 'Ca'}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Render Add Button */}
                              {showAddButton && (
                                <button
                                  type="button"
                                  className="btn-add-shift-grid"
                                  onClick={() =>
                                    onAddAssignment && onAddAssignment(staff, dateStr, shift)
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
