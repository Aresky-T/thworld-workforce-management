import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import { formatDateVi, getApproveStatusLabelAndClass } from '@/utils/dateHelper';
import toast from 'react-hot-toast';
import { Plus, Eye, Trash2 } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import type { DesiredShiftCreateForm } from '@/types/schedule.types';

export const DesiredShiftPage = () => {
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

  // Filters & Pagination state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local drafts for search inputs
  const [draftShiftId, setDraftShiftId] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [draftDateFrom, setDraftDateFrom] = useState('');
  const [draftDateTo, setDraftDateTo] = useState('');

  // Active filters trigger query
  const [filterShiftId, setFilterShiftId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);

  // Form state
  const [workDate, setWorkDate] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [reason, setReason] = useState('');

  // Fetch shifts for dropdowns
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', activeBranchId],
    queryFn: () =>
      api.common.getAllShiftsWithFilter({ branchId: activeBranchId }, { page: 0, size: 100 }),
    enabled: !!activeBranchId,
  });
  const shiftsCache = shiftsRes?.data?.data?.content || [];

  // Fetch desired shift requests
  const { data: desiredRes, isLoading } = useQuery({
    queryKey: [
      'staffDesiredPaginated',
      staffId,
      page,
      size,
      filterShiftId,
      filterStatus,
      filterDateFrom,
      filterDateTo,
    ],
    queryFn: () =>
      api.schedule.getDesiredShiftsForStaff(
        staffId,
        {
          shiftId: filterShiftId || undefined,
          approveStatus: filterStatus || undefined,
          workDateFrom: filterDateFrom || undefined,
          workDateTo: filterDateTo || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
    enabled: !!staffId,
  });
  const desiredShifts = desiredRes?.data?.data?.content || [];
  const pageData = desiredRes?.data?.data || { totalPages: 1, totalElements: 0 };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: DesiredShiftCreateForm) =>
      api.schedule.createDesiredShiftRequest(payload),
    onSuccess: () => {
      toast.success('Đăng ký ca mong muốn thành công!');
      queryClient.invalidateQueries({ queryKey: ['staffDesiredPaginated'] });
      queryClient.invalidateQueries({ queryKey: ['staffDesired'] }); // dashboard query
      handleCloseCreate();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể tạo đăng ký ca';
      toast.error(`Đăng ký thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.deleteDesiredShiftRequest(requestId),
    onSuccess: () => {
      toast.success('Đã hủy đăng ký ca mong muốn thành công!');
      queryClient.invalidateQueries({ queryKey: ['staffDesiredPaginated'] });
      queryClient.invalidateQueries({ queryKey: ['staffDesired'] });
    },
    onError: (err: any) => {
      toast.error(`Hủy đăng ký thất bại: ${err.message}`);
    },
  });

  // Event handlers
  const handleOpenCreate = () => {
    setWorkDate('');
    setShiftId('');
    setReason('');
    setIsCreateOpen(true);
  };

  const handleCloseCreate = () => {
    setIsCreateOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedShift = shiftsCache.find((s: any) => s.id === shiftId || s.code === shiftId);

    if (!workDate || !shiftId) {
      toast.error('Vui lòng điền đầy đủ ngày làm việc và ca trực');
      return;
    }

    const payload = {
      workDate,
      shiftCode: selectedShift?.code || shiftId,
      reason,
    };

    createMutation.mutate(payload);
  };

  const handleDelete = async (requestId: string) => {
    const confirm = await showConfirm('Bạn có chắc chắn muốn hủy đăng ký ca mong muốn này?', {
      title: 'Hủy đăng ký ca',
      confirmText: 'Xác nhận hủy',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(requestId);
    }
  };

  const handleSearch = () => {
    setFilterShiftId(draftShiftId);
    setFilterStatus(draftStatus);
    setFilterDateFrom(draftDateFrom);
    setFilterDateTo(draftDateTo);
    setPage(0);
  };

  const getShiftName = (req: any) => {
    const shift = shiftsCache.find((s: any) => s.id === req.shiftId || s.code === req.shiftCode);
    return shift && shift.startTime && shift.endTime
      ? `${shift.name} (${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)})`
      : req.shiftCode || 'Chưa rõ';
  };

  return (
    <div id="desiredTab" className="tab-pane active">
      {/* Header bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
          Đăng ký ca trực mong muốn
        </h3>
        <button onClick={handleOpenCreate} className="btn btn-primary btn-sm">
          <Plus size={16} /> <span>Đăng ký ca mới</span>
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
            <label htmlFor="filterShiftCode">Ca mong muốn</label>
            <select
              id="filterShiftCode"
              className="form-control"
              value={draftShiftId}
              onChange={(e) => setDraftShiftId(e.target.value)}
            >
              <option value="">Tất cả ca</option>
              {shiftsCache.map((shift: any) => (
                <option key={shift.id} value={shift.id}>
                  {shift.code} - {shift.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterDesiredWorkDateFrom">Ngày làm việc từ</label>
            <input
              type="date"
              id="filterDesiredWorkDateFrom"
              className="form-control"
              value={draftDateFrom}
              onChange={(e) => setDraftDateFrom(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterDesiredWorkDateTo">Ngày làm việc đến</label>
            <input
              type="date"
              id="filterDesiredWorkDateTo"
              className="form-control"
              value={draftDateTo}
              onChange={(e) => setDraftDateTo(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterStatus">Trạng thái</label>
            <select
              id="filterStatus"
              className="form-control"
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PENDING">Chờ duyệt (Pending)</option>
              <option value="APPROVED">Đã duyệt (Approved)</option>
              <option value="REJECTED">Từ chối (Rejected)</option>
            </select>
          </div>
          <div className="form-group mb-0">
            <button
              id="desiredSearchBtn"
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
                <th>Ca làm mong muốn</th>
                <th>Ngày đăng ký làm</th>
                <th>Lý do đăng ký</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách đăng ký ca...
                  </td>
                </tr>
              ) : desiredShifts.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không có đăng ký ca nào.
                  </td>
                </tr>
              ) : (
                desiredShifts.map((req: any) => {
                  const { text: statusText, badgeClass } = getApproveStatusLabelAndClass(
                    req.approveStatus
                  );
                  const isPending =
                    req.approveStatus === 'PENDING' ||
                    req.approveStatus === 'N' ||
                    req.approveStatus === 'WAITFORAPPROVE';

                  return (
                    <tr key={req.id}>
                      <td>
                        <strong>{getShiftName(req)}</strong>
                      </td>
                      <td>{formatDateVi(req.workDate)}</td>
                      <td
                        style={{
                          maxWidth: '200px',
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
                          >
                            <Eye size={12} /> Chi tiết
                          </button>
                          {isPending && (
                            <button
                              onClick={() => handleDelete(req.id)}
                              className="btn btn-danger btn-sm"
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
                Trang {page + 1} / {pageData.totalPages} ({pageData.totalElements} ca)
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
              <h2>Đăng ký ca làm việc mong muốn</h2>
              <button className="close-modal" onClick={handleCloseCreate}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: '1rem 0 0 0' }}>
              <div className="form-group">
                <label>Ngày mong muốn đi làm</label>
                <input
                  type="date"
                  required
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                  className="form-control"
                />
              </div>

              <div className="form-group">
                <label>Chọn ca làm mong muốn</label>
                <select
                  className="form-control"
                  required
                  value={shiftId}
                  onChange={(e) => setShiftId(e.target.value)}
                >
                  <option value="">-- Chọn ca làm việc --</option>
                  {shiftsCache.map((shift: any) => (
                    <option key={shift.id} value={shift.id}>
                      {shift.code} - {shift.name} ({shift.startTime.slice(0, 5)} -{' '}
                      {shift.endTime.slice(0, 5)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Ghi chú / Lý do mong muốn ca này</label>
                <textarea
                  className="form-control"
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ví dụ: Đăng ký làm ca sáng để hỗ trợ chi nhánh, bận buổi chiều..."
                />
              </div>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="btn btn-primary"
                >
                  {createMutation.isPending ? 'Đang gửi...' : 'Đăng ký'}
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
              <h2>Chi tiết Ca Mong Muốn</h2>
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
                <span className="text-muted">Ngày mong muốn làm:</span>
                <span className="fw-bold">{formatDateVi(selectedRequest.workDate)}</span>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Ca làm đăng ký:</span>
                <span className="fw-bold">{getShiftName(selectedRequest)}</span>
              </div>
              <div className="py-2 border-bottom">
                <span className="text-muted d-block mb-1">Ghi chú / Lý do:</span>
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
                <span className="text-muted">Trạng thái phê duyệt:</span>
                <span>
                  <span
                    className={`badge ${getApproveStatusLabelAndClass(selectedRequest.approveStatus).badgeClass}`}
                  >
                    {getApproveStatusLabelAndClass(selectedRequest.approveStatus).text}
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
export default DesiredShiftPage;
