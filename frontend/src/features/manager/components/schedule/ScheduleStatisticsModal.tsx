import React, { useMemo } from 'react';
import { BadgeCheck, CircleX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/common/Modal';
import type { WeekNavigation, ScheduleDataState, SolverJobState } from '../../types/schedule.types';
import { formatYMD, formatDate } from '@/utils/dateHelper';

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
  const { t } = useTranslation();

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

  // Helper to translate staff constraint status
  const getStatusLabel = (status: string) => {
    if (status === 'OK') return t('manager.schedule.statsModal.okStatus');
    if (status === 'Under') return t('manager.schedule.statsModal.underStatus');
    if (status === 'Over') return t('manager.schedule.statsModal.overStatus');
    return status;
  };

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
                      `${t('manager.schedule.statsModal.dateHeader')}: ${formatDate(dateStr).slice(0, 5)}, ${t('manager.schedule.statsModal.shiftHeader')}: ${
                        shiftDetail.name || shiftDetail.startTime
                      }`
                    );
                  }
                });
              }
            }
          });

          if (assignedShiftsForDay.length >= 2) {
            multipleShiftsDays.push(formatDate(dateStr).slice(0, 5));

            // Check overlap
            for (let i = 0; i < assignedShiftsForDay.length; i++) {
              for (let j = i + 1; j < assignedShiftsForDay.length; j++) {
                if (checkShiftOverlap(assignedShiftsForDay[i], assignedShiftsForDay[j])) {
                  overlapIssues.push(
                    `${t('manager.schedule.statsModal.dateHeader')}: ${formatDate(dateStr).slice(0, 5)}, ${t('manager.schedule.statsModal.shiftHeader')}: ${
                      assignedShiftsForDay[i].name || assignedShiftsForDay[i].startTime
                    } & ${assignedShiftsForDay[j].name || assignedShiftsForDay[j].startTime}`
                  );
                }
              }
            }
          }
        });

        const totalHours = totalMinutes / 60;
        const contract = staff.contract;
        const min = contract?.minHoursPerWeek ?? 0;
        const max = contract?.maxHoursPerWeek ?? 0;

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
  }, [hasData, week.daysOfWeek, assignmentsList, schedule, t]);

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
              targetName:
                zone.name || `${t('manager.schedule.statsModal.zoneHeader')} ${zone.code}`,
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
            targetName: t('manager.schedule.zoneGrid.entireCenter'),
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
    t,
  ]);

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('manager.schedule.statsModal.title')}
      size="xl"
      readOnly={true}
      closeOnOverlayClick={true}
      closeText={t('manager.schedule.statsModal.closeBtn')}
      multipleTabs={true}
      generalTabName={t('manager.schedule.statsModal.tabStaff')}
      tabItems={[
        {
          id: 'zone',
          name: t('manager.schedule.statsModal.tabZone'),
          show: true,
          component: (
            <div id="statsZoneTab" className="modal-tab-pane active">
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('manager.schedule.statsModal.zoneHeader')}</th>
                      <th>{t('manager.schedule.statsModal.dateHeader')}</th>
                      <th>{t('manager.schedule.statsModal.shiftHeader')}</th>
                      <th>{t('manager.schedule.statsModal.statusHeader')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!hasData || zoneStats.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="empty-state text-center py-4">
                          {t('manager.schedule.statsModal.noZoneData')}
                        </td>
                      </tr>
                    ) : (
                      zoneStats.map((row) => (
                        <tr key={row.key}>
                          <td>{row.targetName}</td>
                          <td>
                            <div className="badge badge-primary">{formatDate(row.dateStr)}</div>
                          </td>
                          <td>{row.shiftName}</td>
                          <td style={{ color: row.isMet ? '#10B981' : '#ef4444' }}>
                            {row.isMet ? (
                              <>
                                {t('manager.schedule.statsModal.statusMet')} ({row.count}/
                                {row.minReq}) <BadgeCheck size={18} />
                              </>
                            ) : (
                              <>
                                {t('manager.schedule.statsModal.statusMissing')} ({row.count}/
                                {row.minReq}) <CircleX size={18} />
                              </>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ),
        },
      ]}
    >
      <div id="statsStaffTab" className="modal-tab-pane active">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('manager.schedule.statsModal.staffHeader')}</th>
                <th>{t('manager.schedule.statsModal.hoursHeader')}</th>
                <th>{t('manager.schedule.statsModal.multipleShiftsHeader')}</th>
                <th>{t('manager.schedule.statsModal.overlapHeader')}</th>
                <th>{t('manager.schedule.statsModal.leaveHeader')}</th>
              </tr>
            </thead>
            <tbody>
              {!hasData || staffStats.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state text-center py-4">
                    {t('manager.schedule.statsModal.noData')}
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
                      <div className="d-flex flex-column">
                        <span className="text-nowrap">
                          <strong>{staff.totalHours.toFixed(2)}</strong>{' '}
                          <small>
                            ({staff.min}-{staff.max})
                          </small>
                        </span>
                        <span
                          style={{
                            color: staff.statusColor,
                            fontWeight: 'bold',
                            fontSize: '0.8rem',
                          }}
                        >
                          [{getStatusLabel(staff.status)}]
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="d-flex gap-2">
                        {staff.multipleShiftsDays.length > 0
                          ? staff.multipleShiftsDays.map((d, index) => (
                              <div className="badge badge-primary" key={index}>
                                {d}
                              </div>
                            ))
                          : '-'}
                      </div>
                    </td>
                    <td>
                      {staff.overlapIssues.length > 0 ? (
                        staff.overlapIssues.map((issue, index) => (
                          <span key={index} style={{ color: '#ef4444' }}>
                            {issue} 🔴
                          </span>
                        ))
                      ) : (
                        <span style={{ color: '#10B981' }}>
                          {t('manager.schedule.statsModal.none')} <BadgeCheck size={18} />
                        </span>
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
                        <span style={{ color: '#10B981' }}>
                          {t('manager.schedule.statsModal.none')} <BadgeCheck size={18} />
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
};

export default ScheduleStatisticsModal;
