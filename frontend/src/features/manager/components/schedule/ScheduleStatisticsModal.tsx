import React, { useState, useMemo } from 'react';
import { X } from 'lucide-react';
import type { WeekNavigation, ScheduleDataState, SolverJobState } from '../../types/schedule.types';
import { formatYMD, formatDateVi } from '@/utils/dateHelper';

interface ScheduleStatisticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  week: WeekNavigation;
  schedule: ScheduleDataState;
  solver: SolverJobState;
}

const timeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
};

const calculateShiftDuration = (shift: any): number => {
  if (!shift || !shift.startTime || !shift.endTime) return 0;
  const startMin = timeToMinutes(shift.startTime);
  let endMin = timeToMinutes(shift.endTime);
  if (endMin <= startMin) endMin += 24 * 60;
  return endMin - startMin;
};

const checkShiftOverlap = (shift1: any, shift2: any): boolean => {
  const s1 = timeToMinutes(shift1.startTime);
  let e1 = timeToMinutes(shift1.endTime);
  if (e1 <= s1) e1 += 24 * 60;

  const s2 = timeToMinutes(shift2.startTime);
  let e2 = timeToMinutes(shift2.endTime);
  if (e2 <= s2) e2 += 24 * 60;

  return Math.max(s1, s2) < Math.min(e1, e2);
};

const getDayTypeStr = (dateStr: string): 'WEEKDAY' | 'WEEKEND' => {
  const parts = dateStr.split('-');
  const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  const day = d.getDay(); // 0 = Sunday, 6 = Saturday
  if (day === 0 || day === 6) return 'WEEKEND';
  return 'WEEKDAY';
};

export const ScheduleStatisticsModal: React.FC<ScheduleStatisticsModalProps> = ({
  isOpen,
  onClose,
  week,
  schedule,
  solver,
}) => {
  const [activeTab, setActiveTab] = useState<'staff' | 'zone'>('staff');

  const assignmentsList = useMemo(() => {
    return solver.activeJobData?.assignmentList || schedule.dbAssignments || [];
  }, [solver.activeJobData?.assignmentList, schedule.dbAssignments]);

  const requirementList = useMemo(() => {
    return solver.activeJobData?.requirementList || schedule.scheduleData?.requirements || [];
  }, [solver.activeJobData?.requirementList, schedule.scheduleData?.requirements]);

  const hasData = useMemo(() => {
    return (
      (solver.activeJobData?.solverStatus &&
        solver.activeJobData?.solverStatus !== 'NOT_SOLVING') ||
      assignmentsList.length > 0
    );
  }, [solver.activeJobData?.solverStatus, assignmentsList]);

  // Compute staff statistics
  const staffStats = useMemo(() => {
    if (!hasData) return [];

    return [...schedule.staffsCache]
      .sort((a, b) => (a.fullName || '').localeCompare(b.fullName || ''))
      .map((staff) => {
        let totalMinutes = 0;
        const multipleShiftsDays: string[] = [];
        const overlapIssues: string[] = [];
        const leaveConflicts: string[] = [];

        week.daysOfWeek.forEach((day) => {
          const dateStr = formatYMD(day);
          const assignedShiftsForDay: any[] = [];

          // Find assignments for this staff on this day
          const dayAssignments = assignmentsList.filter((assign: any) => {
            const assignStaffId = assign.staff?.id || assign.staffId;
            return String(assignStaffId) === String(staff.id) && assign.workDate === dateStr;
          });

          dayAssignments.forEach((assign: any) => {
            const shiftDetail = schedule.getShiftDetails(assign.shift?.id || assign.shiftId);
            if (shiftDetail) {
              assignedShiftsForDay.push(shiftDetail);
              totalMinutes += calculateShiftDuration(shiftDetail);

              // Check leave conflict
              if (staff.unavailableShifts) {
                staff.unavailableShifts.forEach((unavailable: any) => {
                  let isUnavailable = false;
                  if (unavailable.leaveKind === 'DAILY') {
                    if (dateStr >= unavailable.startDate && dateStr <= unavailable.endDate) {
                      isUnavailable = true;
                    }
                  } else if (unavailable.shiftDate === dateStr) {
                    if (
                      !unavailable.shiftId ||
                      String(unavailable.shiftId) === String(shiftDetail.id)
                    ) {
                      isUnavailable = true;
                    }
                  }
                  if (isUnavailable) {
                    leaveConflicts.push(
                      `Ngày: ${formatDateVi(dateStr).slice(0, 5)}, Ca: ${
                        shiftDetail.name || shiftDetail.startTime
                      }`
                    );
                  }
                });
              }
            }
          });

          if (assignedShiftsForDay.length >= 2) {
            multipleShiftsDays.push(formatDateVi(dateStr).slice(0, 5));

            // Check overlap
            for (let i = 0; i < assignedShiftsForDay.length; i++) {
              for (let j = i + 1; j < assignedShiftsForDay.length; j++) {
                if (checkShiftOverlap(assignedShiftsForDay[i], assignedShiftsForDay[j])) {
                  overlapIssues.push(
                    `Ngày: ${formatDateVi(dateStr).slice(0, 5)}, Ca: ${
                      assignedShiftsForDay[i].name || assignedShiftsForDay[i].startTime
                    } & ${assignedShiftsForDay[j].name || assignedShiftsForDay[j].startTime}`
                  );
                }
              }
            }
          }
        });

        const totalHours = totalMinutes / 60;
        const contract = staff.contract || { minHoursPerWeek: 0, maxHoursPerWeek: 40 };
        const min = contract.minHoursPerWeek ?? 0;
        const max = contract.maxHoursPerWeek ?? 40;

        let status = 'OK';
        let statusColor = '#10B981'; // success
        if (totalHours < min) {
          status = 'Under';
          statusColor = '#f59e0b'; // warning
        } else if (totalHours > max) {
          status = 'Over';
          statusColor = '#ef4444'; // danger
        }

        return {
          id: staff.id,
          fullName: staff.fullName,
          code: staff.code,
          positionName: staff.position?.name,
          totalHours,
          min,
          max,
          status,
          statusColor,
          multipleShiftsDays,
          overlapIssues,
          leaveConflicts,
        };
      });
  }, [hasData, week.daysOfWeek, assignmentsList, schedule]);

  // Compute zone requirements statistics
  const zoneStats = useMemo(() => {
    if (!hasData) return [];

    const statsRows: any[] = [];
    const sortedZones = [...schedule.zonesCache].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '')
    );
    const sortedShifts = [...schedule.shiftsCache].sort((a, b) =>
      (a.startTime || '').localeCompare(b.startTime || '')
    );

    week.daysOfWeek.forEach((day) => {
      const dateStr = formatYMD(day);
      const dayType = getDayTypeStr(dateStr);

      const dailyReqs = requirementList.filter((r: any) => {
        const specDate = r.specificDate;
        const rDayType = typeof r.dayType === 'string' ? r.dayType : r.dayType?.id;
        return specDate === dateStr || rDayType === dayType;
      });

      sortedShifts.forEach((shift) => {
        // Compute stats for each zone
        sortedZones.forEach((zone) => {
          let minReq = 0;
          let foundReq = false;

          const exact = dailyReqs.find(
            (r: any) =>
              String(r.zoneId) === String(zone.id) && String(r.shiftId) === String(shift.id)
          );
          if (exact) {
            minReq = exact.minStaffCount || 0;
            foundReq = true;
          } else {
            const zoneOnly = dailyReqs.find(
              (r: any) => String(r.zoneId) === String(zone.id) && !r.shiftId
            );
            if (zoneOnly) {
              minReq = zoneOnly.minStaffCount || 0;
              foundReq = true;
            }
          }

          // Count assignments for this zone, day, and shift
          const zoneAssignments = assignmentsList.filter(
            (assign: any) =>
              String(assign.zone?.id || assign.zoneId) === String(zone.id) &&
              assign.workDate === dateStr &&
              String(assign.shift?.id || assign.shiftId) === String(shift.id)
          );
          const count = zoneAssignments.filter((a: any) => a.staff || a.staffId).length;

          if (foundReq || count > 0) {
            statsRows.push({
              key: `${zone.id}-${dateStr}-${shift.id}`,
              targetName: zone.name || `Khu vực ${zone.code}`,
              dateStr,
              shiftName: shift.name || shift.startTime,
              count,
              minReq,
              isMet: count >= minReq,
            });
          }
        });

        // Center level requirements (without zoneId)
        let branchExact = dailyReqs.find(
          (r: any) => !r.zoneId && String(r.shiftId) === String(shift.id)
        );
        if (!branchExact) {
          branchExact = dailyReqs.find((r: any) => !r.zoneId && !r.shiftId);
        }

        const branchAssignments = assignmentsList.filter(
          (assign: any) =>
            assign.workDate === dateStr &&
            String(assign.shift?.id || assign.shiftId) === String(shift.id)
        );
        const branchCount = branchAssignments.filter((a: any) => a.staff || a.staffId).length;

        if (branchExact || branchCount > 0) {
          const minReq = branchExact ? branchExact.minStaffCount || 0 : 0;
          statsRows.push({
            key: `branch-${dateStr}-${shift.id}`,
            targetName: 'Toàn trung tâm',
            dateStr,
            shiftName: shift.name || shift.startTime,
            count: branchCount,
            minReq,
            isMet: branchCount >= minReq,
          });
        }
      });
    });

    return statsRows;
  }, [
    hasData,
    schedule.zonesCache,
    schedule.shiftsCache,
    week.daysOfWeek,
    requirementList,
    assignmentsList,
  ]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay show" onClick={onClose}>
      <div
        className="modal-container"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '1000px', width: '95%' }}
      >
        <div className="modal-header">
          <h2>Thống kê Lập lịch</h2>
          <button className="close-modal" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-tabs">
          <div
            className={`modal-tab ${activeTab === 'staff' ? 'active' : ''}`}
            onClick={() => setActiveTab('staff')}
          >
            Theo nhân viên
          </div>
          <div
            className={`modal-tab ${activeTab === 'zone' ? 'active' : ''}`}
            onClick={() => setActiveTab('zone')}
          >
            Theo khu vực
          </div>
        </div>
        <div className="modal-body">
          {activeTab === 'staff' && (
            <div id="statsStaffTab" className="modal-tab-pane active">
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nhân viên</th>
                      <th>Tổng số giờ</th>
                      <th>Trùng ca làm</th>
                      <th>Ca chồng chéo</th>
                      <th>Trùng lịch nghỉ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!hasData || staffStats.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="empty-state text-center py-4">
                          Không có dữ liệu thống kê.
                        </td>
                      </tr>
                    ) : (
                      staffStats.map((staff) => (
                        <tr key={staff.id}>
                          <td>
                            <strong>{staff.fullName}</strong>
                            <br />
                            <small className="text-muted">{staff.code}</small>
                            {staff.positionName && (
                              <>
                                <br />
                                <span
                                  className="badge badge-outline"
                                  style={{
                                    fontSize: '0.65rem',
                                    padding: '1px 4px',
                                    marginTop: '4px',
                                    display: 'inline-block',
                                  }}
                                >
                                  {staff.positionName}
                                </span>
                              </>
                            )}
                          </td>
                          <td>
                            <strong>{staff.totalHours.toFixed(2)}</strong>{' '}
                            <small>
                              ({staff.min}-{staff.max})
                            </small>{' '}
                            <span
                              style={{
                                color: staff.statusColor,
                                fontWeight: 'bold',
                                fontSize: '0.8rem',
                              }}
                            >
                              [{staff.status}]
                            </span>
                          </td>
                          <td>
                            {staff.multipleShiftsDays.length > 0
                              ? staff.multipleShiftsDays.map((d, index) => (
                                  <div key={index}>{d}</div>
                                ))
                              : 'None'}
                          </td>
                          <td>
                            {staff.overlapIssues.length > 0 ? (
                              staff.overlapIssues.map((issue, index) => (
                                <div key={index} style={{ color: '#ef4444' }}>
                                  {issue} 🔴
                                </div>
                              ))
                            ) : (
                              <span style={{ color: '#10B981' }}>None ✅</span>
                            )}
                          </td>
                          <td>
                            {staff.leaveConflicts.length > 0 ? (
                              staff.leaveConflicts.map((lc, index) => (
                                <div key={index} style={{ color: '#ef4444' }}>
                                  {lc} 🔴
                                </div>
                              ))
                            ) : (
                              <span style={{ color: '#10B981' }}>None ✅</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'zone' && (
            <div id="statsZoneTab" className="modal-tab-pane active">
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Khu vực</th>
                      <th>Ngày</th>
                      <th>Ca làm</th>
                      <th>Trạng thái đạt yêu cầu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!hasData || zoneStats.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="empty-state text-center py-4">
                          Không tìm thấy yêu cầu hoặc dữ liệu lập lịch trong giai đoạn này.
                        </td>
                      </tr>
                    ) : (
                      zoneStats.map((row) => (
                        <tr key={row.key}>
                          <td>{row.targetName}</td>
                          <td>{formatDateVi(row.dateStr)}</td>
                          <td>{row.shiftName}</td>
                          <td style={{ color: row.isMet ? '#10B981' : '#ef4444' }}>
                            {row.isMet
                              ? `Met (${row.count}/${row.minReq}) ✅`
                              : `Missing (${row.count}/${row.minReq}) 🔴`}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer mt-4 pt-3 border-top d-flex justify-content-end">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
            style={{ borderRadius: '8px', minWidth: '100px' }}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScheduleStatisticsModal;
