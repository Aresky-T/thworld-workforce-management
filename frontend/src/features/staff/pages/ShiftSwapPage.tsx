import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import { formatYMD, formatDateVi, getApproveStatusLabelAndClass } from '@/utils/dateHelper';
import toast from 'react-hot-toast';
import { showConfirm } from '@/components/common/ConfirmModal';
import { Plus, Eye, Check, Trash2, Users, CheckSquare, User } from 'lucide-react';
import useWeekNavigation from '@/features/manager/hooks/schedule/useWeekNavigation';
import WeekNavigator from '@/components/common/WeekNavigator';
import type { ShiftSwapCreateForm } from '@/types/schedule.types';
import Pagination from '@/components/common/Pagination';

export const ShiftSwapPage = () => {
  const { userInfo, activeBranchId } = useAuthStore();
  const username = userInfo?.username || '';

  // Fetch Staff details to get the correct staffId dynamically if it is missing in userInfo
  const { data: staffRes } = useQuery({
    queryKey: ['staffDetails', username],
    queryFn: () => api.common.getStaffByCode(username),
    enabled: !!username && !userInfo?.id,
  });
  const staffId = userInfo?.id || staffRes?.data?.data?.id || '';
  const queryClient = useQueryClient();

  // Week Navigator State: current Monday
  const week = useWeekNavigation();

  // Pagination states
  const [pageAvailable, setPageAvailable] = useState(0);
  const [sizeAvailable, setSizeAvailable] = useState(10);

  const [pageMy, setPageMy] = useState(0);
  const [sizeMy, setSizeMy] = useState(10);

  const [pageAccepted, setPageAccepted] = useState(0);
  const [sizeAccepted, setSizeAccepted] = useState(10);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);

  // Form states
  const [swapType, setSwapType] = useState<'SWAP' | 'GIVE'>('SWAP');
  const [requesterAssignmentId, setRequesterAssignmentId] = useState<string>('');
  const [desiredWorkDate, setDesiredWorkDate] = useState<string>('');
  const [desiredShiftId, setDesiredShiftId] = useState<string>('');
  const [reason, setReason] = useState<string>('');

  // 1. Fetch Master shifts for dropdown/rendering mapping
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', activeBranchId],
    queryFn: () =>
      api.common.getAllShiftsWithFilter({ branchId: activeBranchId }, { page: 0, size: 100 }),
    enabled: !!activeBranchId,
  });
  const shiftsCache = shiftsRes?.data?.data?.content || [];

  // Helper mapping: shiftId/code -> shift details
  const getShiftDetails = (shiftId: any) => {
    return shiftsCache.find((s: any) => s.id === shiftId || s.code === shiftId);
  };

  // 2. Fetch Master zones for rendering mapping
  const { data: zonesRes } = useQuery({
    queryKey: ['zones', activeBranchId],
    queryFn: () =>
      api.common.getAllZonesWithFilter({ branchId: activeBranchId }, { page: 0, size: 100 }),
    enabled: !!activeBranchId,
  });
  const zonesCache = zonesRes?.data?.data?.content || [];

  // Helper mapping: zoneId -> zone details
  const getZoneDetails = (zoneId: any) => {
    return zonesCache.find((z: any) => z.id === zoneId);
  };

  // 3. Fetch future staff schedule for requested shift dropdown
  // Limit to shifts starting today up to the end of the selected week
  const today = new Date();
  const scheduleStartStr = formatYMD(today);
  const { data: myScheduleRes, isLoading: isMyScheduleLoading } = useQuery({
    queryKey: ['myScheduleForSwap', staffId, scheduleStartStr, week.endStr],
    queryFn: () => api.schedule.getStaffSchedule(staffId, scheduleStartStr, week.endStr),
    enabled: !!staffId && isCreateOpen,
  });
  const myAssignments = myScheduleRes?.data?.data?.assignments || [];

  // Filter future assignments
  const futureAssignments = myAssignments.filter((assign: any) => {
    const shiftStartTime = getShiftDetails(assign.shiftId)?.startTime;
    if (!shiftStartTime) return false;
    const shiftStart = new Date(`${assign.workDate}T${shiftStartTime}`);
    return shiftStart > today;
  });

  // 4. Fetch Available Shift Swaps (Open requests in branch)
  const { data: availableRes, isLoading: isAvailableLoading } = useQuery({
    queryKey: [
      'availableShiftSwaps',
      activeBranchId,
      week.startStr,
      week.endStr,
      pageAvailable,
      sizeAvailable,
    ],
    queryFn: () =>
      api.schedule.getOpenShiftSwapRequests(activeBranchId!, week.startStr, week.endStr, {
        page: pageAvailable,
        size: sizeAvailable,
        sort: ['createdAt,desc'],
      }),
    enabled: !!activeBranchId,
  });
  const availableRequests = availableRes?.data?.data?.content || [];
  const availablePageData = availableRes?.data?.data || { totalPages: 1, totalElements: 0 };

  // 5. Fetch My Shift Swaps
  const { data: mySwapsRes, isLoading: isMySwapsLoading } = useQuery({
    queryKey: ['myShiftSwaps', staffId, week.startStr, week.endStr, pageMy, sizeMy],
    queryFn: () =>
      api.schedule.getShiftSwapRequestsForStaff(
        staffId,
        week.startStr,
        week.endStr,
        {},
        {
          page: pageMy,
          size: sizeMy,
          sort: ['createdAt,desc'],
        }
      ),
    enabled: !!staffId,
  });
  const mySwaps = mySwapsRes?.data?.data?.content || [];
  const mySwapsPageData = mySwapsRes?.data?.data || { totalPages: 1, totalElements: 0 };

  // 6. Fetch Accepted Shift Swaps
  const { data: acceptedSwapsRes, isLoading: isAcceptedSwapsLoading } = useQuery({
    queryKey: [
      'acceptedShiftSwaps',
      staffId,
      week.startStr,
      week.endStr,
      pageAccepted,
      sizeAccepted,
    ],
    queryFn: () =>
      api.schedule.getAcceptedShiftSwapRequests(
        staffId,
        week.startStr,
        week.endStr,
        {},
        {
          page: pageAccepted,
          size: sizeAccepted,
          sort: ['createdAt,desc'],
        }
      ),
    enabled: !!staffId,
  });
  const acceptedSwaps = acceptedSwapsRes?.data?.data?.content || [];
  const acceptedSwapsPageData = acceptedSwapsRes?.data?.data || { totalPages: 1, totalElements: 0 };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: ShiftSwapCreateForm) => api.schedule.createShiftSwapRequest(payload),
    onSuccess: () => {
      toast.success('Tạo yêu cầu đổi/nhường ca thành công!');
      queryClient.invalidateQueries({ queryKey: ['availableShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['staffSchedule'] });
      handleCloseCreate();
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || 'Không thể tạo yêu cầu';
      toast.error(`Gửi yêu cầu thất bại: ${errorMsg}`);
    },
  });

  const acceptMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.acceptShiftSwapRequest(requestId),
    onSuccess: () => {
      toast.success('Chấp nhận yêu cầu thành công. Chờ quản lý duyệt!');
      queryClient.invalidateQueries({ queryKey: ['availableShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['acceptedShiftSwaps'] });
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || 'Không thể chấp nhận';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.cancelShiftSwapRequest(requestId),
    onSuccess: () => {
      toast.success('Hủy yêu cầu thành công!');
      queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['availableShiftSwaps'] });
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || 'Không thể hủy';
      toast.error(`Hủy thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.deleteShiftSwapRequest(requestId),
    onSuccess: () => {
      toast.success('Xóa yêu cầu thành công!');
      queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Xóa thất bại: ${errorMsg}`);
    },
  });

  // Week Navigation handlers
  // const handlePrevWeek = () => {
  //   setSwapWeekStart((prev) => {
  //     const nextMon = new Date(prev);
  //     nextMon.setDate(prev.getDate() - 7);
  //     return nextMon;
  //   });
  // };

  // const handleNextWeek = () => {
  //   setSwapWeekStart((prev) => {
  //     const nextMon = new Date(prev);
  //     nextMon.setDate(prev.getDate() + 7);
  //     return nextMon;
  //   });
  // };

  // const handleThisWeek = () => {
  //   const curr = new Date();
  //   const day = curr.getDay();
  //   const diff = curr.getDate() - day + (day === 0 ? -6 : 1);
  //   const monday = new Date(curr);
  //   monday.setDate(diff);
  //   monday.setHours(0, 0, 0, 0);
  //   setSwapWeekStart(monday);
  // };

  // Create modal handlers
  const handleOpenCreate = () => {
    setSwapType('SWAP');
    setRequesterAssignmentId('');
    setDesiredWorkDate('');
    setDesiredShiftId('');
    setReason('');
    setIsCreateOpen(true);
  };

  const handleCloseCreate = () => {
    setIsCreateOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requesterAssignmentId) {
      toast.error('Vui lòng chọn ca làm việc của bạn muốn Đổi/Nhường');
      return;
    }

    const payload: any = {
      requesterAssignmentId,
      swapType,
      reason,
      startDate: week.startStr,
      endDate: week.endStr,
    };

    if (swapType === 'SWAP') {
      if (!desiredWorkDate || !desiredShiftId) {
        toast.error('Vui lòng điền đầy đủ ngày và ca mong muốn nhận');
        return;
      }
      payload.desiredWorkDate = desiredWorkDate;
      payload.desiredShiftId = desiredShiftId;
    }

    createMutation.mutate(payload);
  };

  const handleAccept = async (requestId: string, isSwapType: boolean) => {
    const confirmMessage = isSwapType
      ? 'Bạn có chắc chắn muốn đồng ý đổi ca này không? Ca làm của bạn sẽ được đổi chéo cho đồng nghiệp này.'
      : 'Bạn có chắc chắn muốn nhận ca làm này không? Ca làm này sẽ được thêm vào lịch của bạn.';

    const confirm = await showConfirm(confirmMessage, {
      title: isSwapType ? 'Đồng ý đổi ca' : 'Nhận ca làm',
      confirmText: 'Đồng ý',
      cancelText: 'Quay lại',
      type: 'info',
    });
    if (confirm) {
      acceptMutation.mutate(requestId);
    }
  };

  const handleCancel = async (requestId: string) => {
    const confirm = await showConfirm('Bạn có chắc chắn muốn hủy yêu cầu này không?', {
      title: 'Hủy yêu cầu',
      confirmText: 'Xác nhận hủy',
      cancelText: 'Quay lại',
      type: 'warning',
    });
    if (confirm) {
      cancelMutation.mutate(requestId);
    }
  };

  const handleDelete = async (requestId: string) => {
    const confirm = await showConfirm('Bạn có chắc chắn muốn xóa vĩnh viễn yêu cầu này không?', {
      title: 'Xóa yêu cầu',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(requestId);
    }
  };

  // Status badge translator
  const translateSwapStatus = (status: string) => {
    status = (status || '').toUpperCase();
    switch (status) {
      case 'OPEN':
        return { text: 'Chờ nhận ca (OPEN)', badgeClass: 'badge-primary' };
      case 'ACCEPTED':
        return { text: 'Đã nhận (Chờ duyệt)', badgeClass: 'badge-warning' };
      case 'APPROVED':
        return { text: 'Đã duyệt (APPROVED)', badgeClass: 'badge-success' };
      case 'REJECTED':
        return { text: 'Từ chối (REJECTED)', badgeClass: 'badge-danger' };
      case 'COMPLETED':
        return { text: 'Hoàn thành', badgeClass: 'badge-success' };
      case 'CANCELLED':
        return { text: 'Đã hủy', badgeClass: 'badge-danger' };
      case 'EXPIRED':
        return { text: 'Hết hạn', badgeClass: 'badge-secondary' };
      default:
        return { text: status, badgeClass: 'badge-secondary' };
    }
  };

  return (
    <div className="tab-pane active">
      {/* Top Banner Control Panel */}
      <div
        className="staff-swap-action-panel glass-panel mb-3 d-flex flex-wrap justify-content-between align-items-center gap-3"
        style={{ padding: '1rem 1.5rem' }}
      >
        <div className="d-flex align-items-center gap-3 flex-wrap">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Đổi ca & Nhường ca</h3>
        </div>
        <WeekNavigator week={week} />
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary d-flex align-items-center gap-1"
          style={{ fontSize: '0.85rem', padding: '8px 16px' }}
        >
          <Plus size={16} /> Đăng ký đổi/nhường ca
        </button>
      </div>

      {/* 1. Available Swap/Give Requests */}
      <div className="glass-panel mb-4">
        <h4
          className="mb-3 d-flex align-items-center gap-2"
          style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary)' }}
        >
          <Users size={16} className="icon-sm" /> <span>Cơ hội nhận ca (Available Requests)</span>
        </h4>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Người gửi</th>
                <th>Loại</th>
                <th>Ca muốn Đổi/Nhượng</th>
                <th>Ca mong muốn nhận</th>
                <th>Lý do</th>
                <th>Hết hạn</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isAvailableLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách yêu cầu khả dụng...
                  </td>
                </tr>
              ) : availableRequests.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không có yêu cầu đổi/nhường ca nào khả dụng của đồng nghiệp trong tuần này.
                  </td>
                </tr>
              ) : (
                availableRequests.map((req) => {
                  const isSwapType = req.swapType === 'SWAP';
                  const reqShift = getShiftDetails(req.requesterShiftId);
                  const desShift = getShiftDetails(req.desiredShiftId);
                  return (
                    <tr key={req.id}>
                      <td>
                        <strong>
                          {req.requesterName
                            ? `${req.requesterName} (${req.requesterCode})`
                            : `Staff #${req.requesterId}`}
                        </strong>
                      </td>
                      <td>
                        <span className={`badge ${isSwapType ? 'badge-primary' : 'badge-outline'}`}>
                          {isSwapType ? 'Đổi ca (SWAP)' : 'Nhượng ca (GIVE)'}
                        </span>
                      </td>
                      <td>
                        <span className="fw-semibold">
                          {formatDateVi(req.requesterWorkDate || '')}
                        </span>
                        <br />
                        <small className="text-muted">
                          {reqShift?.name || req.requesterShiftId}
                          {/* ({reqShift?.startTime ? reqShift.startTime.slice(0, 5) : 'N/A'} -{' '}
                          {reqShift?.endTime ? reqShift.endTime.slice(0, 5) : 'N/A'}) */}
                        </small>
                      </td>
                      <td>
                        {isSwapType && req.desiredShiftId ? (
                          <>
                            <span className="fw-semibold">
                              {formatDateVi(req.desiredWorkDate || '')}
                            </span>
                            <br />
                            <small className="text-muted">
                              {desShift?.name || req.desiredShiftId}
                              {/* ({desShift?.startTime ? desShift.startTime.slice(0, 5) : 'N/A'} -{' '}
                              {desShift?.endTime ? desShift.endTime.slice(0, 5) : 'N/A'}) */}
                            </small>
                          </>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td
                        style={{
                          maxWidth: '200px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={req.reason || 'Lý do trống'}
                      >
                        {req.reason || '-'}
                      </td>
                      <td>
                        {req.expiresAt
                          ? new Date(req.expiresAt).toLocaleString('vi-VN')
                          : 'Vô thời hạn'}
                      </td>
                      <td>
                        <button
                          onClick={() => handleAccept(req.id, isSwapType)}
                          className="btn btn-success btn-sm d-inline-flex align-items-center gap-1"
                          disabled={acceptMutation.isPending}
                        >
                          <Check size={12} /> Đồng ý nhận
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Available Pagination */}
        {availablePageData.totalElements > 0 && (
          <div
            className="pagination-bar mt-3 d-flex justify-content-between align-items-center"
            style={{ flexWrap: 'wrap', gap: '1rem' }}
          >
            <div
              className="pagination-nav"
              style={{ display: 'flex', gap: '4px', alignItems: 'center' }}
            >
              <button
                onClick={() => setPageAvailable(0)}
                disabled={pageAvailable === 0}
                className="page-btn btn btn-outline btn-sm"
              >
                {'<<'}
              </button>
              <button
                onClick={() => setPageAvailable((p) => Math.max(0, p - 1))}
                disabled={pageAvailable === 0}
                className="page-btn btn btn-outline btn-sm"
              >
                {'<'}
              </button>
              <span className="page-info" style={{ margin: '0 8px', fontSize: '0.85rem' }}>
                Trang {pageAvailable + 1} / {availablePageData.totalPages} (
                {availablePageData.totalElements} yêu cầu)
              </span>
              <button
                onClick={() =>
                  setPageAvailable((p) => Math.min(availablePageData.totalPages - 1, p + 1))
                }
                disabled={pageAvailable >= availablePageData.totalPages - 1}
                className="page-btn btn btn-outline btn-sm"
              >
                {'>'}
              </button>
              <button
                onClick={() => setPageAvailable(availablePageData.totalPages - 1)}
                disabled={pageAvailable >= availablePageData.totalPages - 1}
                className="page-btn btn btn-outline btn-sm"
              >
                {'>>'}
              </button>
            </div>
            <div
              className="pagination-size"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
            >
              <span>Dòng mỗi trang:</span>
              <select
                className="form-control"
                style={{ width: 'auto', padding: '4px 24px 4px 8px', height: 'auto' }}
                value={sizeAvailable}
                onChange={(e) => {
                  setSizeAvailable(Number(e.target.value));
                  setPageAvailable(0);
                }}
              >
                {[5, 10, 20, 50].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 2. Accepted Requests (Ca làm đã nhận) */}
      <div className="glass-panel mb-4">
        <h4
          className="mb-3 d-flex align-items-center gap-2"
          style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary)' }}
        >
          <CheckSquare size={16} className="icon-sm" />{' '}
          <span>Ca làm đã nhận (Accepted Requests)</span>
        </h4>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Người gửi</th>
                <th>Loại</th>
                <th>Ca của người gửi</th>
                <th>Ca của bạn (SWAP)</th>
                <th>Hết hạn</th>
                {/* <th>Trạng thái yêu cầu</th> */}
                <th>Phê duyệt từ Quản lý</th>
              </tr>
            </thead>
            <tbody>
              {isAcceptedSwapsLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách ca đã nhận...
                  </td>
                </tr>
              ) : acceptedSwaps.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Bạn chưa nhận hoặc đổi ca làm nào trong tuần này.
                  </td>
                </tr>
              ) : (
                acceptedSwaps.map((req: any) => {
                  const isSwapType = req.swapType === 'SWAP';
                  const reqShift = getShiftDetails(req.requesterShiftId);
                  const desShift = getShiftDetails(req.desiredShiftId);
                  // const statusInfo = translateSwapStatus(req.status);
                  const mngAppInfo = getApproveStatusLabelAndClass(req.managerApprovedStatus);
                  return (
                    <tr key={req.id}>
                      <td>
                        <strong>
                          {req.requesterName
                            ? `${req.requesterName} (${req.requesterCode})`
                            : `Staff #${req.requesterId}`}
                        </strong>
                      </td>
                      <td>
                        <span className={`badge ${isSwapType ? 'badge-primary' : 'badge-outline'}`}>
                          {isSwapType ? 'Đổi ca (SWAP)' : 'Nhượng ca (GIVE)'}
                        </span>
                      </td>
                      <td>
                        <span className="fw-semibold">{formatDateVi(req.requesterWorkDate)}</span>
                        <br />
                        <small className="text-muted">
                          {reqShift?.name || req.requesterShiftId}
                          {/* ({reqShift?.startTime ? reqShift.startTime.slice(0, 5) : 'N/A'} -{' '} */}
                          {/* {reqShift?.endTime ? reqShift.endTime.slice(0, 5) : 'N/A'}) */}
                        </small>
                      </td>
                      <td>
                        {isSwapType && req.desiredShiftId ? (
                          <>
                            <span className="fw-semibold">{formatDateVi(req.desiredWorkDate)}</span>
                            <br />
                            <small className="text-muted">
                              {desShift?.name || req.desiredShiftId}
                              {/* ({desShift?.startTime ? desShift.startTime.slice(0, 5) : 'N/A'} -{' '} */}
                              {/* {desShift?.endTime ? desShift.endTime.slice(0, 5) : 'N/A'}) */}
                            </small>
                          </>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        {req.expiresAt
                          ? new Date(req.expiresAt).toLocaleString('vi-VN')
                          : 'Vô thời hạn'}
                      </td>
                      {/* <td>
                        <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.text}</span>
                      </td> */}
                      <td>
                        <span className={`badge ${mngAppInfo.badgeClass}`}>{mngAppInfo.text}</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Accepted Pagination */}
        {acceptedSwapsPageData.totalElements > 0 && (
          <div
            className="pagination-bar mt-3 d-flex justify-content-between align-items-center"
            style={{ flexWrap: 'wrap', gap: '1rem' }}
          >
            <div
              className="pagination-nav"
              style={{ display: 'flex', gap: '4px', alignItems: 'center' }}
            >
              <button
                onClick={() => setPageAccepted(0)}
                disabled={pageAccepted === 0}
                className="page-btn btn btn-outline btn-sm"
              >
                {'<<'}
              </button>
              <button
                onClick={() => setPageAccepted((p) => Math.max(0, p - 1))}
                disabled={pageAccepted === 0}
                className="page-btn btn btn-outline btn-sm"
              >
                {'<'}
              </button>
              <span className="page-info" style={{ margin: '0 8px', fontSize: '0.85rem' }}>
                Trang {pageAccepted + 1} / {acceptedSwapsPageData.totalPages} (
                {acceptedSwapsPageData.totalElements} ca)
              </span>
              <button
                onClick={() =>
                  setPageAccepted((p) => Math.min(acceptedSwapsPageData.totalPages - 1, p + 1))
                }
                disabled={pageAccepted >= acceptedSwapsPageData.totalPages - 1}
                className="page-btn btn btn-outline btn-sm"
              >
                {'>'}
              </button>
              <button
                onClick={() => setPageAccepted(acceptedSwapsPageData.totalPages - 1)}
                disabled={pageAccepted >= acceptedSwapsPageData.totalPages - 1}
                className="page-btn btn btn-outline btn-sm"
              >
                {'>>'}
              </button>
            </div>
            <div
              className="pagination-size"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
            >
              <span>Dòng mỗi trang:</span>
              <select
                className="form-control"
                style={{ width: 'auto', padding: '4px 24px 4px 8px', height: 'auto' }}
                value={sizeAccepted}
                onChange={(e) => {
                  setSizeAccepted(Number(e.target.value));
                  setPageAccepted(0);
                }}
              >
                {[5, 10, 20, 50].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 3. My Shift Swap Requests (Yêu cầu của tôi) */}
      <div className="glass-panel mb-4">
        <h4
          className="mb-3 d-flex align-items-center gap-2"
          style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary)' }}
        >
          <User size={16} className="icon-sm" /> <span>Yêu cầu của tôi (My Requests)</span>
        </h4>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Loại</th>
                <th>Ca của bạn</th>
                <th>Ca muốn đổi lấy</th>
                <th>Hết hạn</th>
                <th>Trạng thái yêu cầu</th>
                <th>Người nhận</th>
                <th>Phê duyệt từ Quản lý</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isMySwapsLoading ? (
                <tr>
                  <td
                    colSpan={8}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách yêu cầu của bạn...
                  </td>
                </tr>
              ) : mySwaps.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Bạn chưa tạo yêu cầu nào trong tuần này.
                  </td>
                </tr>
              ) : (
                mySwaps.map((req: any) => {
                  const isSwapType = req.swapType === 'SWAP';
                  const reqShift = getShiftDetails(req.requesterShiftId);
                  const desShift = getShiftDetails(req.desiredShiftId);
                  const statusInfo = translateSwapStatus(req.status);
                  const mngAppInfo = getApproveStatusLabelAndClass(req.managerApprovedStatus);

                  const canCancel = req.status === 'OPEN';
                  const canDelete =
                    req.status === 'OPEN' ||
                    req.status === 'CANCELLED' ||
                    req.status === 'REJECTED';

                  return (
                    <tr key={req.id}>
                      <td>
                        <span className={`badge ${isSwapType ? 'badge-primary' : 'badge-outline'}`}>
                          {isSwapType ? 'Đổi ca (SWAP)' : 'Nhượng ca (GIVE)'}
                        </span>
                      </td>
                      <td>
                        <span className="fw-semibold">{formatDateVi(req.requesterWorkDate)}</span>
                        <br />
                        <small className="text-muted">
                          {reqShift?.name || req.requesterShiftId} (
                          {reqShift?.startTime ? reqShift.startTime.slice(0, 5) : 'N/A'} -{' '}
                          {reqShift?.endTime ? reqShift.endTime.slice(0, 5) : 'N/A'})
                        </small>
                      </td>
                      <td>
                        {isSwapType && req.desiredShiftId ? (
                          <>
                            <span className="fw-semibold">{formatDateVi(req.desiredWorkDate)}</span>
                            <br />
                            <small className="text-muted">
                              {desShift?.name || req.desiredShiftId} (
                              {desShift?.startTime ? desShift.startTime.slice(0, 5) : 'N/A'} -{' '}
                              {desShift?.endTime ? desShift.endTime.slice(0, 5) : 'N/A'})
                            </small>
                          </>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        {req.expiresAt
                          ? new Date(req.expiresAt).toLocaleString('vi-VN')
                          : 'Vô thời hạn'}
                      </td>
                      <td>
                        <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.text}</span>
                      </td>
                      <td>
                        {req.targetStaffName ? (
                          <strong>
                            {req.targetStaffName} ({req.targetStaffCode})
                          </strong>
                        ) : req.targetId ? (
                          `Staff #${req.targetId}`
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${mngAppInfo.badgeClass}`}>{mngAppInfo.text}</span>
                      </td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => setSelectedRequest(req)}
                            className="btn btn-outline btn-sm"
                            title="Chi tiết"
                          >
                            <Eye size={12} /> Chi tiết
                          </button>
                          {canCancel && (
                            <button
                              onClick={() => handleCancel(req.id)}
                              className="btn btn-warning btn-sm"
                              title="Hủy yêu cầu"
                            >
                              Hủy
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(req.id)}
                              className="btn btn-danger btn-sm"
                              title="Xóa yêu cầu"
                            >
                              <Trash2 size={12} /> Xóa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* My Pagination */}
        {mySwapsPageData.totalElements > 0 && (
          <Pagination
            page={pageMy}
            setPage={setPageMy}
            size={sizeMy}
            setSize={setSizeMy}
            totalPages={mySwapsPageData.totalPages}
            totalElements={mySwapsPageData.totalElements}
          />
        )}
      </div>

      {/* Creation Modal */}
      {isCreateOpen && (
        <div className="modal-overlay show" onClick={handleCloseCreate}>
          <div
            className="modal-container"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '500px' }}
          >
            <div className="modal-header">
              <h2>Đăng ký Đổi / Nhường ca</h2>
              <button className="close-modal" onClick={handleCloseCreate}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: '1rem 0 0 0' }}>
              <div className="form-group">
                <label>Loại</label>
                <select
                  className="form-control"
                  value={swapType}
                  onChange={(e) => setSwapType(e.target.value as any)}
                >
                  <option value="SWAP">Đổi ca trực chéo (SWAP)</option>
                  <option value="GIVE">Nhường ca trực (GIVE)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Chọn ca làm việc của bạn muốn Đổi / Nhường</label>
                <select
                  className="form-control"
                  required
                  value={requesterAssignmentId}
                  onChange={(e) => setRequesterAssignmentId(e.target.value)}
                >
                  <option value="">-- Chọn ca làm việc của bạn --</option>
                  {isMyScheduleLoading ? (
                    <option disabled>Đang tải danh sách ca...</option>
                  ) : futureAssignments.length === 0 ? (
                    <option disabled>Không có ca tương lai khả dụng trong tuần này</option>
                  ) : (
                    futureAssignments.map((assign: any) => {
                      const sh = getShiftDetails(assign.shiftId);
                      const zo = getZoneDetails(assign.zoneId);
                      const shiftName = sh
                        ? `${sh.name} (${sh.startTime ? sh.startTime.slice(0, 5) : 'N/A'} - ${sh.endTime ? sh.endTime.slice(0, 5) : 'N/A'})`
                        : assign.shiftId;
                      const zoneName = zo ? zo.name : 'Chung';
                      return (
                        <option key={assign.id} value={assign.id}>
                          {formatDateVi(assign.workDate)}: {shiftName} [{zoneName}]
                        </option>
                      );
                    })
                  )}
                </select>
              </div>

              {swapType === 'SWAP' && (
                <div className="form-row">
                  <div className="form-group">
                    <label>Ngày mong muốn nhận</label>
                    <input
                      type="date"
                      required
                      value={desiredWorkDate}
                      onChange={(e) => setDesiredWorkDate(e.target.value)}
                      className="form-control"
                    />
                  </div>
                  <div className="form-group">
                    <label>Ca mong muốn nhận</label>
                    <select
                      className="form-control"
                      required
                      value={desiredShiftId}
                      onChange={(e) => setDesiredShiftId(e.target.value)}
                    >
                      <option value="">-- Chọn ca mong muốn --</option>
                      {shiftsCache.map((shift: any) => (
                        <option key={shift.id} value={shift.id}>
                          {shift.name} ({shift.startTime ? shift.startTime.slice(0, 5) : 'N/A'} -{' '}
                          {shift.endTime ? shift.endTime.slice(0, 5) : 'N/A'})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label>Lý do</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ghi rõ lý do Đổi / Nhường ca..."
                />
              </div>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="btn btn-primary"
                >
                  {createMutation.isPending ? 'Đang gửi...' : 'Gửi yêu cầu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* My ShiftSwap Details Modal */}
      {selectedRequest && (
        <div className="modal-overlay show" onClick={() => setSelectedRequest(null)}>
          <div
            className="modal-container"
            onClick={(e) => e.stopPropagation()}
            // style={{ maxWidth: '450px' }}
          >
            <div className="modal-header">
              <h2>Chi tiết Yêu cầu Đổi / Nhường ca</h2>
              <button className="close-modal" onClick={() => setSelectedRequest(null)}>
                &times;
              </button>
            </div>
            <div className="mt-3">
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Mã yêu cầu:</span>
                <span className="fw-bold">#{selectedRequest.id}</span>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Loại:</span>
                <span className="fw-bold">
                  {selectedRequest.swapType === 'SWAP' ? 'Đổi ca (SWAP)' : 'Nhường ca (GIVE)'}
                </span>
              </div>
              <div className="py-2 border-bottom">
                <span className="text-muted d-block mb-1">Ca của bạn:</span>
                <p
                  className="mb-0 fw-semibold"
                  style={{
                    background: 'rgba(255,255,255,0.02)',
                    padding: '8px',
                    borderRadius: '6px',
                  }}
                >
                  {formatDateVi(selectedRequest.requesterWorkDate)} {' - '}
                  {getShiftDetails(selectedRequest.requesterShiftId)?.name ||
                    selectedRequest.requesterShiftId}
                </p>
              </div>
              {selectedRequest.swapType === 'SWAP' && (
                <div className="py-2 border-bottom">
                  <span className="text-muted d-block mb-1">Ca mong muốn nhận:</span>
                  <p
                    className="mb-0 fw-semibold"
                    style={{
                      background: 'rgba(255,255,255,0.02)',
                      padding: '8px',
                      borderRadius: '6px',
                    }}
                  >
                    Ngày: {formatDateVi(selectedRequest.desiredWorkDate)}
                    <br />
                    Ca trực:{' '}
                    {getShiftDetails(selectedRequest.desiredShiftId)?.name ||
                      selectedRequest.desiredShiftId}
                  </p>
                </div>
              )}
              <div className="py-2 border-bottom">
                <span className="text-muted d-block mb-1">Lý do:</span>
                <p
                  className="mb-0 fw-semibold"
                  style={{
                    background: 'rgba(255,255,255,0.02)',
                    padding: '8px',
                    borderRadius: '6px',
                  }}
                >
                  {selectedRequest.reason || 'Không có lý do ghi nhận.'}
                </p>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Hết hạn:</span>
                <span className="fw-semibold">
                  {selectedRequest.expiresAt
                    ? new Date(selectedRequest.expiresAt).toLocaleString('vi-VN')
                    : 'Vô thời hạn'}
                </span>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Trạng thái yêu cầu:</span>
                <span>
                  <span
                    className={`badge ${translateSwapStatus(selectedRequest.status).badgeClass}`}
                  >
                    {translateSwapStatus(selectedRequest.status).text}
                  </span>
                </span>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Phê duyệt của Quản lý:</span>
                <span>
                  <span
                    className={`badge ${getApproveStatusLabelAndClass(selectedRequest.managerApprovedStatus).badgeClass}`}
                  >
                    {getApproveStatusLabelAndClass(selectedRequest.managerApprovedStatus).text}
                  </span>
                </span>
              </div>
            </div>
            <div className="modal-footer mt-4 pt-3 border-top">
              <button onClick={() => setSelectedRequest(null)} className="btn btn-outline w-100">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShiftSwapPage;
