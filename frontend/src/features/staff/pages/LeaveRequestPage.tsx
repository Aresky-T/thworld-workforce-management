import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import {
  formatDateVi,
  translateLeaveType,
  translateLeaveKind,
  getApproveStatusLabelAndClass,
} from '@/utils/dateHelper';
import { showConfirm } from '@/components/common/ConfirmModal';
import toast from 'react-hot-toast';
import { Plus, Eye, Trash2 } from 'lucide-react';
import type { LeaveRequestCreateForm } from '@/types/schedule.types';

export const LeaveRequestPage = () => {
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

  // Table pagination & filters state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local drafts for search inputs
  const [draftType, setDraftType] = useState('');
  const [draftKind, setDraftKind] = useState('');
  const [draftStart, setDraftStart] = useState('');
  const [draftEnd, setDraftEnd] = useState('');

  // Active filters trigger query
  const [filterType, setFilterType] = useState('');
  const [filterKind, setFilterKind] = useState('');
  const [filterStart, setFilterStart] = useState('');
  const [filterEnd, setFilterEnd] = useState('');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);

  // Form state
  const [leaveKind, setLeaveKind] = useState<'DAILY' | 'SHIFT'>('DAILY');
  const [leaveType, setLeaveType] = useState('ANNUAL_LEAVE');
  const [reason, setReason] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [shiftDate, setShiftDate] = useState('');
  const [shiftCode, setShiftCode] = useState('');

  // Fetch shifts for dropdown
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', activeBranchId],
    queryFn: () =>
      api.common.getAllShiftsWithFilter({ branchId: activeBranchId }, { page: 0, size: 100 }),
    enabled: !!activeBranchId && isCreateOpen,
  });
  const shiftsCache = shiftsRes?.data?.data?.content || [];

  // Fetch paginated leave requests
  const { data: leavesRes, isLoading } = useQuery({
    queryKey: [
      'staffLeavesPaginated',
      staffId,
      page,
      size,
      filterType,
      filterKind,
      filterStart,
      filterEnd,
    ],
    queryFn: () =>
      api.schedule.getLeaveRequestsForStaff(
        staffId,
        {
          leaveType: filterType || undefined,
          leaveKind: filterKind || undefined,
          leaveStart: filterStart || undefined,
          leaveEnd: filterEnd || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
    enabled: !!staffId,
  });
  const leaveRequests = leavesRes?.data?.data?.content || [];
  const pageData = leavesRes?.data?.data || { totalPages: 1, totalElements: 0 };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: LeaveRequestCreateForm) => api.schedule.createLeaveRequest(payload),
    onSuccess: () => {
      toast.success('Gửi yêu cầu nghỉ phép thành công!');
      queryClient.invalidateQueries({ queryKey: ['staffLeavesPaginated'] });
      queryClient.invalidateQueries({ queryKey: ['staffLeaves'] }); // Invalidate dashboard query too
      handleCloseCreate();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể tạo yêu cầu';
      toast.error(`Gửi yêu cầu thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.deleteLeaveRequest(requestId),
    onSuccess: () => {
      toast.success('Đã hủy yêu cầu nghỉ phép thành công!');
      queryClient.invalidateQueries({ queryKey: ['staffLeavesPaginated'] });
      queryClient.invalidateQueries({ queryKey: ['staffLeaves'] });
    },
    onError: (err: any) => {
      toast.error(`Hủy yêu cầu thất bại: ${err.message}`);
    },
  });

  // Event handlers
  const handleOpenCreate = () => {
    setLeaveKind('DAILY');
    setLeaveType('ANNUAL_LEAVE');
    setReason('');
    setStartDate('');
    setEndDate('');
    setShiftDate('');
    setShiftCode('');
    setIsCreateOpen(true);
  };

  const handleCloseCreate = () => {
    setIsCreateOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = {
      leaveType,
      leaveKind,
      reason,
    };

    if (leaveKind === 'DAILY') {
      if (!startDate || !endDate) {
        toast.error('Vui lòng chọn ngày bắt đầu và kết thúc');
        return;
      }
      payload.startDate = startDate;
      payload.endDate = endDate;
    } else {
      if (!shiftDate || !shiftCode) {
        toast.error('Vui lòng chọn ngày và ca cần nghỉ');
        return;
      }
      payload.shiftDate = shiftDate;
      payload.shiftCode = shiftCode;
    }

    createMutation.mutate(payload);
  };

  const handleDelete = async (requestId: string) => {
    const confirm = await showConfirm('Bạn có chắc chắn muốn hủy yêu cầu nghỉ phép này?', {
      title: 'Hủy yêu cầu nghỉ phép',
      confirmText: 'Xác nhận hủy',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(requestId);
    }
  };

  const handleSearch = () => {
    setFilterType(draftType);
    setFilterKind(draftKind);
    setFilterStart(draftStart);
    setFilterEnd(draftEnd);
    setPage(0);
  };

  return (
    <div id="leaveTab" className="tab-pane active">
      {/* Header bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
          Yêu cầu Nghỉ phép & Nghỉ giờ
        </h3>
        <button onClick={handleOpenCreate} className="btn btn-primary btn-sm">
          <Plus size={16} /> <span>Yêu cầu mới</span>
        </button>
      </div>

      {/* Filter panel */}
      <div className="glass-panel search-panel mb-3">
        <div
          className="search-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1rem',
            alignItems: 'flex-end',
          }}
        >
          <div className="form-group mb-0">
            <label htmlFor="filterLeaveType">Loại nghỉ phép</label>
            <select
              id="filterLeaveType"
              className="form-control"
              value={draftType}
              onChange={(e) => setDraftType(e.target.value)}
            >
              <option value="">Tất cả loại</option>
              <option value="ANNUAL_LEAVE">Phép năm (Annual Leave)</option>
              <option value="SICK_LEAVE">Nghỉ ốm (Sick Leave)</option>
              <option value="PERSONAL">Việc riêng (Personal Leave)</option>
              <option value="UNPAID">Nghỉ không lương (Unpaid Leave)</option>
              <option value="MATERNITY">Nghỉ thai sản (Maternity Leave)</option>
            </select>
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterLeaveKind">Phạm vi nghỉ</label>
            <select
              id="filterLeaveKind"
              className="form-control"
              value={draftKind}
              onChange={(e) => setDraftKind(e.target.value)}
            >
              <option value="">Tất cả phạm vi</option>
              <option value="DAILY">Theo ngày (Daily Leave)</option>
              <option value="SHIFT">Theo ca (Shift Leave)</option>
            </select>
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterLeaveStart">Từ ngày</label>
            <input
              type="date"
              id="filterLeaveStart"
              className="form-control"
              value={draftStart}
              onChange={(e) => setDraftStart(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterLeaveEnd">Đến ngày</label>
            <input
              type="date"
              id="filterLeaveEnd"
              className="form-control"
              value={draftEnd}
              onChange={(e) => setDraftEnd(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <button
              id="leaveSearchBtn"
              onClick={handleSearch}
              className="btn btn-primary"
              style={{ height: '38px' }}
            >
              Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* List content */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Phạm vi</th>
                <th>Loại nghỉ</th>
                <th>Ngày bắt đầu</th>
                <th>Ngày kết thúc</th>
                <th>Ngày nghỉ ca</th>
                <th>Thông tin ca</th>
                <th>Lý do</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={9}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải dữ liệu nghỉ phép...
                  </td>
                </tr>
              ) : leaveRequests.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không có yêu cầu nghỉ phép nào khớp với bộ lọc.
                  </td>
                </tr>
              ) : (
                leaveRequests.map((req: any) => {
                  const { text: statusText, badgeClass } = getApproveStatusLabelAndClass(
                    req.status
                  );
                  const isPending =
                    req.status === 'PENDING' ||
                    req.status === 'N' ||
                    req.status === 'WAITFORAPPROVE';

                  return (
                    <tr key={req.id}>
                      <td>
                        <span className="badge bg-secondary">
                          {translateLeaveKind(req.leaveKind)}
                        </span>
                      </td>
                      <td>
                        <strong>{translateLeaveType(req.leaveType)}</strong>
                      </td>
                      <td>{req.startDate || '-'}</td>
                      <td>{req.endDate || '-'}</td>
                      <td>{req.shiftDate || '-'}</td>
                      <td>{req.shiftCode || '-'}</td>
                      <td
                        style={{
                          maxWidth: '150px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={req.reason}
                      >
                        {req.reason || '-'}
                      </td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{statusText}</span>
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
                          {isPending && (
                            <button
                              onClick={() => handleDelete(req.id)}
                              className="btn btn-danger btn-sm"
                              title="Hủy yêu cầu"
                              style={{ display: 'inline-flex', alignItems: 'center' }}
                            >
                              <Trash2 size={12} /> Hủy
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

        {/* Pagination */}
        {pageData.totalElements > 0 && (
          <div
            className="pagination-bar mt-3 d-flex justify-content-between align-items-center"
            style={{ flexWrap: 'wrap', gap: '1rem' }}
          >
            <div
              className="pagination-nav"
              style={{ display: 'flex', gap: '4px', alignItems: 'center' }}
            >
              <button
                onClick={() => setPage(0)}
                disabled={page === 0}
                className="page-btn btn btn-outline btn-sm"
              >
                {'<<'}
              </button>
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="page-btn btn btn-outline btn-sm"
              >
                {'<'}
              </button>
              <span className="page-info" style={{ margin: '0 8px', fontSize: '0.85rem' }}>
                Trang {page + 1} / {pageData.totalPages} ({pageData.totalElements} yêu cầu)
              </span>
              <button
                onClick={() => setPage((p) => Math.min(pageData.totalPages - 1, p + 1))}
                disabled={page >= pageData.totalPages - 1}
                className="page-btn btn btn-outline btn-sm"
              >
                {'>'}
              </button>
              <button
                onClick={() => setPage(pageData.totalPages - 1)}
                disabled={page >= pageData.totalPages - 1}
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
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value));
                  setPage(0);
                }}
              >
                {[5, 10, 20, 50, 100].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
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
              <h2>Tạo yêu cầu nghỉ phép mới</h2>
              <button className="close-modal" onClick={handleCloseCreate}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: '1rem 0 0 0' }}>
              <div className="form-group">
                <label>Phạm vi nghỉ phép</label>
                <select
                  className="form-control"
                  value={leaveKind}
                  onChange={(e) => setLeaveKind(e.target.value as any)}
                >
                  <option value="DAILY">Nghỉ cả ngày (Theo ngày)</option>
                  <option value="SHIFT">Nghỉ ca làm việc (Theo ca)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Loại hình nghỉ</label>
                <select
                  className="form-control"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                >
                  <option value="ANNUAL_LEAVE">Phép năm</option>
                  <option value="SICK_LEAVE">Nghỉ ốm</option>
                  <option value="PERSONAL">Việc riêng</option>
                  <option value="UNPAID">Nghỉ không lương</option>
                  <option value="MATERNITY">Nghỉ thai sản</option>
                </select>
              </div>

              {leaveKind === 'DAILY' ? (
                <div className="form-row">
                  <div className="form-group">
                    <label>Ngày bắt đầu</label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="form-control"
                    />
                  </div>
                  <div className="form-group">
                    <label>Ngày kết thúc</label>
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="form-control"
                    />
                  </div>
                </div>
              ) : (
                <div className="form-row">
                  <div className="form-group">
                    <label>Ngày nghỉ ca</label>
                    <input
                      type="date"
                      required
                      value={shiftDate}
                      onChange={(e) => setShiftDate(e.target.value)}
                      className="form-control"
                    />
                  </div>
                  <div className="form-group">
                    <label>Chọn ca cần nghỉ</label>
                    <select
                      className="form-control"
                      required
                      value={shiftCode}
                      onChange={(e) => setShiftCode(e.target.value)}
                    >
                      <option value="">-- Chọn ca làm việc --</option>
                      {shiftsCache.map((shift: any) => (
                        <option key={shift.id} value={shift.code}>
                          {shift.name} ({shift.startTime.slice(0, 5)} - {shift.endTime.slice(0, 5)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label>Lý do nghỉ phép</label>
                <textarea
                  className="form-control"
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ghi rõ lý do xin nghỉ phép..."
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

      {/* Details Modal */}
      {selectedRequest && (
        <div className="modal-overlay show" onClick={() => setSelectedRequest(null)}>
          <div
            className="modal-container"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '450px' }}
          >
            <div className="modal-header">
              <h2>Chi tiết Yêu cầu Nghỉ phép</h2>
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
                <span className="text-muted">Phạm vi nghỉ:</span>
                <span className="fw-bold">{translateLeaveKind(selectedRequest.leaveKind)}</span>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Loại hình nghỉ:</span>
                <span className="fw-bold">{translateLeaveType(selectedRequest.leaveType)}</span>
              </div>
              {selectedRequest.leaveKind === 'DAILY' ? (
                <>
                  <div className="d-flex justify-content-between py-2 border-bottom">
                    <span className="text-muted">Ngày bắt đầu:</span>
                    <span className="fw-bold">{formatDateVi(selectedRequest.startDate)}</span>
                  </div>
                  <div className="d-flex justify-content-between py-2 border-bottom">
                    <span className="text-muted">Ngày kết thúc:</span>
                    <span className="fw-bold">{formatDateVi(selectedRequest.endDate)}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="d-flex justify-content-between py-2 border-bottom">
                    <span className="text-muted">Ngày nghỉ ca:</span>
                    <span className="fw-bold">{formatDateVi(selectedRequest.shiftDate)}</span>
                  </div>
                  <div className="d-flex justify-content-between py-2 border-bottom">
                    <span className="text-muted">Ca xin nghỉ:</span>
                    <span className="fw-bold">{selectedRequest.shiftCode}</span>
                  </div>
                </>
              )}
              <div className="py-2 border-bottom">
                <span className="text-muted d-block mb-1">Lý do nghỉ:</span>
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
                <span className="text-muted">Trạng thái:</span>
                <span>
                  <span
                    className={`badge ${getApproveStatusLabelAndClass(selectedRequest.status).badgeClass}`}
                  >
                    {getApproveStatusLabelAndClass(selectedRequest.status).text}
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
export default LeaveRequestPage;
