import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import api from '@/apis';
import { getActualCurrentWeekRange, formatYMD, formatDateVi } from '@/utils/dateHelper';
import events, { SCHEDULE_EVENTS } from '@/events';
import {
  Clock,
  CalendarCheck,
  CalendarDays,
  HeartHandshake,
  MapPin,
  Sparkles,
  Bell,
} from 'lucide-react';
import { useStaffStore } from '@/store/useStaffStore';
import { MonthlyWorkingHoursChart } from '@/features/staff/components/dashboard/MonthlyWorkingHoursChart';

export const DashboardPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { id: staffId, branchId } = useStaffStore();

  // Date ranges
  const { startStr: actualWeekStart, endStr: actualWeekEnd } = getActualCurrentWeekRange();

  // Next week date range calculation
  const today = new Date();
  const nextMonday = new Date(today);
  const day = today.getDay();
  const diff = today.getDate() - day + (day === 0 ? -6 : 1) + 7;
  nextMonday.setDate(diff);
  const nextSunday = new Date(nextMonday);
  nextSunday.setDate(nextMonday.getDate() + 6);
  const nextWeekStart = formatYMD(nextMonday);
  const nextWeekEnd = formatYMD(nextSunday);

  // Listen to SSE schedule events to reload dashboard data
  useEffect(() => {
    const handleScheduleEvent = (payload: any) => {
      const eventWeekStart = payload?.weekStart;
      const eventWeekEnd = payload?.weekEnd;

      // Dashboard shows both current week & next week
      const isCurrentWeek = eventWeekStart === actualWeekStart && eventWeekEnd === actualWeekEnd;
      const isNextWeek = eventWeekStart === nextWeekStart && eventWeekEnd === nextWeekEnd;

      if (isCurrentWeek || isNextWeek || !eventWeekStart) {
        queryClient.invalidateQueries({ queryKey: ['staffSchedule'] });
      }

      const currentYear = new Date().getFullYear();
      const affectsCurrentYear =
        !eventWeekStart ||
        eventWeekStart.startsWith(String(currentYear)) ||
        (typeof eventWeekEnd === 'string' && eventWeekEnd.startsWith(String(currentYear)));
      if (affectsCurrentYear) {
        queryClient.invalidateQueries({
          queryKey: ['staffMonthlyHours', staffId, currentYear],
        });
      }
    };

    events.on(SCHEDULE_EVENTS.NEW_SCHEDULE_PUBLISHED, handleScheduleEvent);
    events.on(SCHEDULE_EVENTS.STAFF_SCHEDULE_UPDATED, handleScheduleEvent);

    return () => {
      events.off(SCHEDULE_EVENTS.NEW_SCHEDULE_PUBLISHED, handleScheduleEvent);
      events.off(SCHEDULE_EVENTS.STAFF_SCHEDULE_UPDATED, handleScheduleEvent);
    };
  }, [queryClient, staffId, actualWeekStart, actualWeekEnd, nextWeekStart, nextWeekEnd]);

  // Queries
  // 1. Fetch shifts, zones for color coding and duration mapping
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', branchId],
    queryFn: () =>
      api.common.getAllShiftsWithFilter({ branchId: branchId }, { page: 0, size: 100 }),
    enabled: !!branchId,
    staleTime: 5 * 60_000,
  });
  const shiftsCache = useMemo(() => shiftsRes?.data?.data?.content || [], [shiftsRes]);

  const { data: zonesRes } = useQuery({
    queryKey: ['zones', branchId],
    queryFn: () =>
      api.common.getAllZonesWithFilter({ branchId: branchId }, { page: 0, size: 100 }),
    enabled: !!branchId,
    staleTime: 5 * 60_000,
  });
  const zonesCache = useMemo(() => zonesRes?.data?.data?.content || [], [zonesRes])

  // Helper: map shift details
  const getShiftDetails = (shiftId: string) => {
    return shiftsCache.find((shift) => shift.id === shiftId);
  };

  const getZoneDetails = (zoneId: string) => {
    return zonesCache.find((zone) => zone.id === zoneId);
  };

  // 2. Fetch actual week schedule (current week)
  const { data: actualWeekScheduleRes } = useQuery({
    queryKey: ['staffSchedule', staffId, actualWeekStart, actualWeekEnd],
    queryFn: () => api.schedule.getStaffSchedule(staffId || '', actualWeekStart, actualWeekEnd),
    enabled: !!staffId,
  });
  const actualWeekAssignments = actualWeekScheduleRes?.data?.data?.assignments || [];

  // 3. Fetch next week schedule
  const { data: nextWeekScheduleRes } = useQuery({
    queryKey: ['staffSchedule', staffId, nextWeekStart, nextWeekEnd],
    queryFn: () => api.schedule.getStaffSchedule(staffId || '', nextWeekStart, nextWeekEnd),
    enabled: !!staffId,
  });
  const nextWeekAssignments = nextWeekScheduleRes?.data?.data?.assignments || [];

  // 4. Fetch leave requests (current week)
  const { data: leavesRes } = useQuery({
    queryKey: ['staffLeaves', staffId, actualWeekStart, actualWeekEnd],
    queryFn: () =>
      api.schedule.getLeaveRequestsForStaff(
        staffId || '',
        { leaveStart: actualWeekStart, leaveEnd: actualWeekEnd },
        { page: 0, size: 100 }
      ),
    enabled: !!staffId,
  });
  const actualWeekLeaveRequests = leavesRes?.data?.data?.content || [];

  // 5. Fetch desired shifts (current week)
  const { data: desiredRes } = useQuery({
    queryKey: ['staffDesired', staffId, actualWeekStart, actualWeekEnd],
    queryFn: () =>
      api.schedule.getDesiredShiftsForStaff(
        staffId || '',
        { workDateFrom: actualWeekStart, workDateTo: actualWeekEnd },
        { page: 0, size: 100 }
      ),
    enabled: !!staffId,
  });
  const actualWeekDesiredShifts = desiredRes?.data?.data?.content || [];

  // Calculation of weekly stats
  let actualTotalHours = 0;
  const actualShiftsCount = actualWeekAssignments.length;

  actualWeekAssignments.forEach((assign: any) => {
    const shiftObj = getShiftDetails(assign.shiftId);
    if (shiftObj) {
      actualTotalHours += shiftObj.durationHours || 8;
    } else if (assign.actualStart && assign.actualEnd) {
      const [h1, m1] = assign.actualStart.split(':').map(Number);
      const [h2, m2] = assign.actualEnd.split(':').map(Number);
      let diffMin = h2 * 60 + m2 - (h1 * 60 + m1);
      if (diffMin < 0) diffMin += 24 * 60;
      actualTotalHours += diffMin / 60;
    } else {
      actualTotalHours += 8; // fallback
    }
  });

  // Leave status breakdown
  const leaveApproved = actualWeekLeaveRequests.filter(
    (r: any) => r.status === 'APPROVED' || r.status === 'A'
  ).length;
  const leavePending = actualWeekLeaveRequests.filter(
    (r: any) => r.status === 'PENDING' || r.status === 'N' || r.status === 'WAITFORAPPROVE'
  ).length;
  const leaveTotal = actualWeekLeaveRequests.length;
  const leaveApprovedPct = leaveTotal > 0 ? (leaveApproved / leaveTotal) * 100 : 0;
  const leavePendingPct = leaveTotal > 0 ? (leavePending / leaveTotal) * 100 : 0;

  // Desired shift breakdown
  const desiredApproved = actualWeekDesiredShifts.filter(
    (r: any) => r.approveStatus === 'APPROVED' || r.approveStatus === 'A'
  ).length;
  const desiredPending = actualWeekDesiredShifts.filter(
    (r: any) =>
      r.approveStatus === 'PENDING' ||
      r.approveStatus === 'N' ||
      r.approveStatus === 'WAITFORAPPROVE'
  ).length;
  const desiredTotal = actualWeekDesiredShifts.length;
  const desiredApprovedPct = desiredTotal > 0 ? (desiredApproved / desiredTotal) * 100 : 0;
  const desiredPendingPct = desiredTotal > 0 ? (desiredPending / desiredTotal) * 100 : 0;

  const renderShiftTimeRange = (shift?: any): string => {
    if (!shift) return 'N/A';
    const shiftStart = shift?.startTime ? shift.startTime.slice(0, 5) : 'N/A';
    const shiftEnd = shift?.endTime ? shift.endTime.slice(0, 5) : 'N/A';
    return `${shiftStart} - ${shiftEnd}`;
  };

  return (
    <div id="dashboardTab" className="tab-pane active">
      <div className="dashboard-grid">
        {/* Total Hours Card */}
        <div className="stat-card">
          <div className="stat-icon primary">
            <Clock size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">
              {t('staff.dashboard.hoursValue', { hours: actualTotalHours })}
            </span>
            <span className="stat-label">{t('staff.dashboard.hoursWorked')}</span>
          </div>
        </div>

        {/* Total Shifts Card */}
        <div className="stat-card">
          <div className="stat-icon success">
            <CalendarCheck size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{actualShiftsCount}</span>
            <span className="stat-label">{t('staff.dashboard.shiftsCount')}</span>
          </div>
        </div>

        {/* Leaves Card */}
        <div className="stat-card">
          <div className="stat-icon warning">
            <CalendarDays size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">
              {leaveApproved + leavePending}{' '}
              <small style={{ fontSize: '0.85rem', fontWeight: 'normal' }}>
                {t('staff.dashboard.leavePending', { count: leavePending })}
              </small>
            </span>
            <span className="stat-label">{t('staff.dashboard.leaveRequests')}</span>
          </div>
        </div>

        {/* Desired Shifts Card */}
        <div className="stat-card">
          <div className="stat-icon danger">
            <HeartHandshake size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">
              {desiredApproved + desiredPending}{' '}
              <small style={{ fontSize: '0.85rem', fontWeight: 'normal' }}>
                {t('staff.dashboard.leavePending', { count: desiredPending })}
              </small>
            </span>
            <span className="stat-label">{t('staff.dashboard.desiredShifts')}</span>
          </div>
        </div>
      </div>

      <div className="row">
        {/* Next Week Shifts */}
        <div className="col-lg-7 col-md-12 mb-4">
          <div className="glass-panel" style={{ padding: '1.5rem', height: '100%' }}>
            <h3
              className="mb-3 d-flex align-items-center gap-2"
              style={{ fontSize: '1.1rem', fontWeight: 700 }}
            >
              <Sparkles size={18} style={{ color: 'var(--primary)' }} />
              <span>{t('staff.dashboard.nextWeekShifts')}</span>
              <span
                id="nextWeekShiftsDates"
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 'normal',
                  color: 'var(--text-muted)',
                  marginLeft: '8px',
                }}
              >
                ({formatDateVi(nextWeekStart)} - {formatDateVi(nextWeekEnd)})
              </span>
            </h3>
            <div className="table-container" style={{ maxHeight: '300px', overflowY: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('staff.dashboard.table.date')}</th>
                    <th>{t('staff.dashboard.table.shift')}</th>
                    <th>{t('staff.dashboard.table.time')}</th>
                    <th>{t('staff.dashboard.table.zone')}</th>
                    <th>{t('staff.dashboard.table.notes')}</th>
                  </tr>
                </thead>
                <tbody>
                  {nextWeekAssignments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="empty-state"
                        style={{ textAlign: 'center', padding: '1.5rem' }}
                      >
                        {t('staff.dashboard.noShiftsNextWeek')}
                      </td>
                    </tr>
                  ) : (
                    [...nextWeekAssignments]
                      .sort(
                        (a: any, b: any) =>
                          new Date(a.workDate).getTime() - new Date(b.workDate).getTime()
                      )
                      .map((assign: any, index: number) => {
                        const shift = getShiftDetails(assign.shiftId);
                        const zone = getZoneDetails(assign.zoneId);

                        return (
                          <tr key={assign.id || index}>
                            <td>
                              <strong>{formatDateVi(assign.workDate)}</strong>
                            </td>
                            <td>
                              <span className="badge badge-primary">
                                {shift?.name || 'Chưa rõ'}
                              </span>
                            </td>
                            <td>
                              <span className="badge badge-outline">
                                {renderShiftTimeRange(shift)}
                              </span>
                            </td>
                            <td>
                              <span className="badge badge-outline">
                                <MapPin
                                  size={12}
                                  style={{
                                    display: 'inline',
                                    marginRight: '4px',
                                    verticalAlign: 'middle',
                                  }}
                                />
                                {zone?.name || t('staff.dashboard.general')}
                              </span>
                            </td>
                            <td>
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                {assign.notes || '-'}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Requests Summary Progress */}
        <div className="col-lg-5 col-md-12 mb-4">
          <div className="glass-panel" style={{ padding: '1.5rem', height: '100%' }}>
            <h3
              className="mb-3 d-flex align-items-center gap-2"
              style={{ fontSize: '1.1rem', fontWeight: 700 }}
            >
              <Bell size={18} style={{ color: 'var(--color-warning)' }} />
              <span>{t('staff.dashboard.requestsSummary')}</span>
            </h3>
            <div className="d-flex flex-column gap-3" id="requestsSummaryBody">
              {/* Leave Requests Progress */}
              <div
                className="p-3 rounded-3"
                style={{
                  background: 'var(--color-surface-subtle)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div className="d-flex justify-content-between mb-2">
                  <span className="fw-bold" style={{ fontSize: '0.9rem' }}>
                    {t('staff.dashboard.leaveRequestLabel')}
                  </span>
                  <span className="badge bg-secondary" style={{ fontSize: '0.75rem' }}>
                    {t('staff.dashboard.leaveTotal', { count: leaveTotal })}
                  </span>
                </div>
                <div
                  className="progress"
                  style={{
                    height: '8px',
                    background: 'var(--color-border)',
                    borderRadius: '4px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    className="progress-bar bg-success"
                    role="progressbar"
                    style={{ width: `${leaveApprovedPct}%` }}
                  ></div>
                  <div
                    className="progress-bar bg-warning"
                    role="progressbar"
                    style={{ width: `${leavePendingPct}%` }}
                  ></div>
                </div>
                <div
                  className="d-flex justify-content-between mt-2"
                  style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
                >
                  <span>{t('staff.dashboard.leaveApproved', { count: leaveApproved })}</span>
                  <span>{t('staff.dashboard.leavePendingSummary', { count: leavePending })}</span>
                </div>
              </div>

              {/* Desired Shifts Progress */}
              <div
                className="p-3 rounded-3"
                style={{
                  background: 'var(--color-surface-subtle)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div className="d-flex justify-content-between mb-2">
                  <span className="fw-bold" style={{ fontSize: '0.9rem' }}>
                    {t('staff.dashboard.desiredShifts')}
                  </span>
                  <span className="badge bg-secondary" style={{ fontSize: '0.75rem' }}>
                    {t('staff.dashboard.desiredTotal', { count: desiredTotal })}
                  </span>
                </div>
                <div
                  className="progress"
                  style={{
                    height: '8px',
                    background: 'var(--color-border)',
                    borderRadius: '4px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    className="progress-bar bg-success"
                    role="progressbar"
                    style={{ width: `${desiredApprovedPct}%` }}
                  ></div>
                  <div
                    className="progress-bar bg-warning"
                    role="progressbar"
                    style={{ width: `${desiredPendingPct}%` }}
                  ></div>
                </div>
                <div
                  className="d-flex justify-content-between mt-2"
                  style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
                >
                  <span>{t('staff.dashboard.desiredApproved', { count: desiredApproved })}</span>
                  <span>{t('staff.dashboard.desiredPending', { count: desiredPending })}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <MonthlyWorkingHoursChart staffId={staffId} />
    </div>
  );
};
export default DashboardPage;
