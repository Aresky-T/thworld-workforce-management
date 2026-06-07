import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import { getActualCurrentWeekRange, formatYMD, formatDateVi } from '@/utils/dateHelper';
import {
  Clock,
  CalendarCheck,
  CalendarDays,
  HeartHandshake,
  MapPin,
  Sparkles,
  Bell,
} from 'lucide-react';

export const DashboardPage = () => {
  const { userInfo, activeBranchId } = useAuthStore();
  const username = userInfo?.username || '';

  // Fetch Staff details to get the correct staffId dynamically if it is missing in userInfo
  const { data: staffRes } = useQuery({
    queryKey: ['staffDetails', username],
    queryFn: () => api.common.getStaffByCode(username),
    enabled: !!username && !userInfo?.id,
  });
  const staffId: string = userInfo?.id || staffRes?.data?.data?.id || '';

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

  // Queries
  // 1. Fetch shifts for color coding and duration mapping
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', activeBranchId],
    queryFn: () =>
      api.common.getAllShiftsWithFilter({ branchId: activeBranchId }, { page: 0, size: 1000 }),
    enabled: !!activeBranchId,
  });
  const shiftsCache = shiftsRes?.data?.data?.content || [];

  // Helper: map shift details
  const getShiftDetails = (shiftId: any) => {
    return shiftsCache.find((s: any) => s.id === shiftId || s.code === shiftId);
  };

  // 2. Fetch actual week schedule (current week)
  const { data: actualWeekScheduleRes } = useQuery({
    queryKey: ['staffSchedule', staffId, actualWeekStart, actualWeekEnd],
    queryFn: () => api.schedule.getStaffSchedule(staffId, actualWeekStart, actualWeekEnd),
    enabled: !!staffId,
  });
  const actualWeekAssignments =
    actualWeekScheduleRes?.data?.data?.assignments || [];

  // 3. Fetch next week schedule
  const { data: nextWeekScheduleRes } = useQuery({
    queryKey: ['staffSchedule', staffId, nextWeekStart, nextWeekEnd],
    queryFn: () => api.schedule.getStaffSchedule(staffId, nextWeekStart, nextWeekEnd),
    enabled: !!staffId,
  });
  const nextWeekAssignments =
    nextWeekScheduleRes?.data?.data?.assignments || [];

  // 4. Fetch leave requests (current week)
  const { data: leavesRes } = useQuery({
    queryKey: ['staffLeaves', staffId, actualWeekStart, actualWeekEnd],
    queryFn: () =>
      api.schedule.getLeaveRequestsForStaff(
        staffId,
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
        staffId,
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

  return (
    <div id="dashboardTab" className="tab-pane active">
      <div className="dashboard-grid">
        {/* Total Hours Card */}
        <div className="stat-card">
          <div className="stat-icon primary">
            <Clock size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{actualTotalHours} giờ</span>
            <span className="stat-label">Số giờ làm việc (Tuần này)</span>
          </div>
        </div>

        {/* Total Shifts Card */}
        <div className="stat-card">
          <div className="stat-icon success">
            <CalendarCheck size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{actualShiftsCount}</span>
            <span className="stat-label">Số ca làm việc (Tuần này)</span>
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
                ({leavePending} chờ duyệt)
              </small>
            </span>
            <span className="stat-label">Yêu cầu nghỉ phép (Tuần này)</span>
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
                ({desiredPending} chờ duyệt)
              </small>
            </span>
            <span className="stat-label">Ca đăng ký mong muốn</span>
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
              <span>Ca làm việc tuần tới</span>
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
                    <th>Ngày</th>
                    <th>Ca làm việc</th>
                    <th>Thời gian</th>
                    <th>Khu vực / Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {nextWeekAssignments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="empty-state"
                        style={{ textAlign: 'center', padding: '1.5rem' }}
                      >
                        Không có ca làm việc nào được phân công tuần tới.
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
                        const timeRange = (shift && shift.startTime && shift.endTime)
                          ? `${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)}`
                          : `${assign.actualStart?.slice(0, 5) || 'N/A'} - ${assign.actualEnd?.slice(0, 5) || 'N/A'}`;

                        return (
                          <tr key={assign.id || index}>
                            <td>
                              <strong>{formatDateVi(assign.workDate)}</strong>
                            </td>
                            <td>
                              <span
                                className="badge"
                                style={{
                                  background: shift?.colorCode || 'var(--primary)',
                                  fontSize: '0.8rem',
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                }}
                              >
                                {shift?.name || assign.shiftCode || 'Chưa rõ'}
                              </span>
                            </td>
                            <td>{timeRange}</td>
                            <td>
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                <MapPin
                                  size={12}
                                  style={{
                                    display: 'inline',
                                    marginRight: '4px',
                                    verticalAlign: 'middle',
                                  }}
                                />
                                {assign.notes || 'Chung'}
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
              <Bell size={18} style={{ color: '#FBBF24' }} />
              <span>Tóm tắt trạng thái yêu cầu</span>
            </h3>
            <div className="d-flex flex-column gap-3" id="requestsSummaryBody">
              {/* Leave Requests Progress */}
              <div
                className="p-3 rounded-3"
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--surface-border)',
                }}
              >
                <div className="d-flex justify-content-between mb-2">
                  <span className="fw-bold" style={{ fontSize: '0.9rem' }}>
                    Yêu cầu nghỉ phép
                  </span>
                  <span className="badge bg-secondary" style={{ fontSize: '0.75rem' }}>
                    {leaveTotal} tổng số
                  </span>
                </div>
                <div
                  className="progress"
                  style={{
                    height: '8px',
                    background: 'rgba(255, 255, 255, 0.1)',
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
                  <span>{leaveApproved} Đã duyệt</span>
                  <span>{leavePending} Chờ duyệt</span>
                </div>
              </div>

              {/* Desired Shifts Progress */}
              <div
                className="p-3 rounded-3"
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--surface-border)',
                }}
              >
                <div className="d-flex justify-content-between mb-2">
                  <span className="fw-bold" style={{ fontSize: '0.9rem' }}>
                    Ca đăng ký mong muốn
                  </span>
                  <span className="badge bg-secondary" style={{ fontSize: '0.75rem' }}>
                    {desiredTotal} tổng số
                  </span>
                </div>
                <div
                  className="progress"
                  style={{
                    height: '8px',
                    background: 'rgba(255, 255, 255, 0.1)',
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
                  <span>{desiredApproved} Đã duyệt</span>
                  <span>{desiredPending} Chờ duyệt</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;
