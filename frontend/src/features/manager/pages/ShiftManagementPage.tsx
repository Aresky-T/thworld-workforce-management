import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import { formatDateTimeVi } from '@/utils/dateHelper';

export const ShiftManagementPage = () => {
  const { activeBranchId } = useAuthStore();
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states
  const [inputCode, setInputCode] = useState('');
  const [inputName, setInputName] = useState('');
  const [inputShiftType, setInputShiftType] = useState('');
  const [inputStatus, setInputStatus] = useState('');

  // Actual search query states
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterShiftType, setFilterShiftType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const handleSearch = () => {
    setFilterCode(inputCode);
    setFilterName(inputName);
    setFilterShiftType(inputShiftType);
    setFilterStatus(inputStatus);
    setPage(0);
  };

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<any>(null);

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('08:00:00');
  const [endTime, setEndTime] = useState('17:00:00');
  const [durationHours, setDurationHours] = useState<number>(8);
  const [shiftType, setShiftType] = useState('REGULAR');
  const [breakMinutes, setBreakMinutes] = useState<number>(60);
  const [colorCode, setColorCode] = useState('#3b82f6');
  const [status, setStatus] = useState<'A' | 'D'>('A');

  // Fetch shifts list for active branch
  const { data: shiftsRes, isLoading } = useQuery({
    queryKey: [
      'branchShiftsManager',
      activeBranchId,
      page,
      size,
      filterCode,
      filterName,
      filterShiftType,
      filterStatus,
    ],
    queryFn: () =>
      api.common.getAllShiftsWithFilter(
        {
          branchId: activeBranchId,
          code: filterCode || undefined,
          name: filterName || undefined,
          shiftType: filterShiftType || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
    enabled: !!activeBranchId,
  });
  const shiftsResData = shiftsRes?.data?.data;
  const shifts = shiftsResData?.content || [];
  const pageData = {
    totalPages: shiftsResData?.totalPages || 1,
    totalElements: shiftsResData?.totalElements || 0,
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: api.common.createShift,
    onSuccess: () => {
      toast.success('Thêm ca trực mới thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchShiftsManager'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể tạo ca trực';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateShift(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật ca trực thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchShiftsManager'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.common.deleteShift,
    onSuccess: () => {
      toast.success('Xóa ca trực thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchShiftsManager'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingShift(null);
    setCode('');
    setName('');
    setStartTime('08:00:00');
    setEndTime('17:00:00');
    setDurationHours(8);
    setShiftType('REGULAR');
    setBreakMinutes(60);
    setColorCode('#3b82f6');
    setStatus('A');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (shift: any) => {
    setEditingShift(shift);
    setCode(shift.code || '');
    setName(shift.name || '');
    setStartTime(shift.startTime || '08:00:00');
    setEndTime(shift.endTime || '17:00:00');
    setDurationHours(shift.durationHours || 8);
    setShiftType(shift.shiftType || 'REGULAR');
    setBreakMinutes(shift.breakMinutes || 60);
    setColorCode(shift.colorCode || '#3b82f6');
    setStatus(shift.status || 'A');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !name) {
      toast.error('Vui lòng điền mã và tên ca trực');
      return;
    }

    if (!activeBranchId) {
      toast.error('Thiếu mã chi nhánh hoạt động');
      return;
    }

    const payload = {
      name,
      startTime: startTime.length === 5 ? `${startTime}:00` : startTime,
      endTime: endTime.length === 5 ? `${endTime}:00` : endTime,
      durationHours: Number(durationHours),
      shiftType,
      breakMinutes: Number(breakMinutes),
      colorCode,
      status,
      branchId: activeBranchId,
    };

    if (editingShift) {
      updateMutation.mutate({ id: editingShift.id, payload });
    } else {
      createMutation.mutate({ code, ...payload });
    }
  };

  const handleDelete = async (id: string, scode: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa ca trực "${scode}"?`, {
      title: 'Xóa ca trực',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  const renderShiftType = (type: string) => {
    switch (type) {
      case 'MORNING':
        return <span className="badge badge-outline">Ca sáng (Morning)</span>;
      case 'AFTERNOON':
        return <span className="badge badge-outline">Ca chiều (Afternoon)</span>;
      case 'NIGHT':
        return <span className="badge badge-outline">Ca đêm (Night)</span>;
      default:
        return <span className="badge badge-outline">{type}</span>;
    }
  };

  return (
    <div className="tab-pane active">
      {/* Top action bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
          Quản lý Ca làm việc (Shifts)
        </h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo ca trực mới</span>
        </button>
      </div>

      {/* Filter panel */}
      <div className="glass-panel search-panel mb-3" style={{ padding: '1.25rem' }}>
        <div
          className="search-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
          }}
        >
          <div className="form-group mb-0">
            <label htmlFor="filterShiftCode">Mã ca làm</label>
            <input
              id="filterShiftCode"
              type="text"
              className="form-control"
              placeholder="Tìm theo mã ca..."
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterShiftName">Tên ca làm</label>
            <input
              id="filterShiftName"
              type="text"
              className="form-control"
              placeholder="Tìm theo tên ca..."
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterShiftType">Loại ca</label>
            <select
              id="filterShiftType"
              className="form-control"
              value={inputShiftType}
              onChange={(e) => setInputShiftType(e.target.value)}
            >
              <option value="">Tất cả loại ca</option>
              <option value="MORNING">Ca sáng (Morning)</option>
              <option value="AFTERNOON">Ca chiều (Afternoon)</option>
              <option value="NIGHT">Ca đêm (Night)</option>
            </select>
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterShiftStatus">Trạng thái</label>
            <select
              id="filterShiftStatus"
              className="form-control"
              value={inputStatus}
              onChange={(e) => setInputStatus(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="A">Hoạt động</option>
              <option value="D">Ngừng hoạt động</option>
            </select>
          </div>
          <div className="form-group mb-0 flex-end">
            <button type="button" className="btn btn-primary" onClick={handleSearch}>
              Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* Shifts table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Mã ca</th>
                <th>Tên ca trực</th>
                <th>Thời gian</th>
                <th>Thời lượng</th>
                <th>Nghỉ giữa ca</th>
                <th>Loại ca</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={10}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách ca trực...
                  </td>
                </tr>
              ) : shifts.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không tìm thấy ca trực nào cho chi nhánh này.
                  </td>
                </tr>
              ) : (
                shifts.map((shift, index) => {
                  const isActive = shift.status === 'A';
                  return (
                    <tr key={shift.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <code>{shift.code}</code>
                      </td>
                      <td>{shift.name}</td>
                      <td>
                        <span className="badge badge-primary">
                          <strong>
                            {shift.startTime?.slice(0, 5)} - {shift.endTime?.slice(0, 5)}
                          </strong>
                        </span>
                      </td>
                      <td>{shift.durationHours} giờ</td>
                      <td>{shift.breakMinutes} phút</td>
                      <td>
                        <small>{renderShiftType(shift.shiftType || '')}</small>
                      </td>
                      <td>
                        <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
                          {isActive ? 'Hoạt động' : 'Tạm dừng'}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-outline">
                          {formatDateTimeVi(shift.createdAt || '')}
                        </span>
                      </td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenEdit(shift)}
                            className="btn btn-outline btn-sm"
                            title="Sửa ca trực"
                          >
                            <Edit2 size={12} /> Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(shift.id || '', shift.code || '')}
                            className="btn btn-danger btn-sm"
                            title="Xóa ca trực"
                          >
                            <Trash2 size={12} /> Xóa
                          </button>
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
          <Pagination
            page={page}
            size={size}
            totalPages={pageData.totalPages}
            totalElements={pageData.totalElements}
            setPage={setPage}
            setSize={setSize}
          />
        )}
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay show" onClick={handleCloseModal}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingShift ? 'Chỉnh sửa ca trực' : 'Tạo ca trực mới'}</h2>
              <button className="close-modal" onClick={handleCloseModal}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Mã ca trực (Ví dụ: HC, CA_1)</label>
                <input
                  type="text"
                  required
                  disabled={!!editingShift}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Mã ca trực..."
                />
              </div>

              <div className="form-group">
                <label>Tên ca trực</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Hành chính, Ca sáng..."
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Giờ bắt đầu</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Giờ kết thúc</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Thời lượng làm việc (Giờ)</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={durationHours}
                    onChange={(e) => setDurationHours(Number(e.target.value))}
                  />
                </div>
                <div className="form-group">
                  <label>Thời gian nghỉ ngơi (Phút)</label>
                  <input
                    type="number"
                    required
                    value={breakMinutes}
                    onChange={(e) => setBreakMinutes(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Màu sắc nhận diện lịch</label>
                  <input
                    type="color"
                    value={colorCode}
                    onChange={(e) => setColorCode(e.target.value)}
                    style={{ height: '38px', padding: '2px', cursor: 'pointer' }}
                  />
                </div>
                <div className="form-group">
                  <label>Trạng thái hoạt động</label>
                  <select
                    className="form-control"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                  >
                    <option value="A">Hoạt động</option>
                    <option value="D">Ngừng hoạt động</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="btn btn-primary w-100"
                >
                  Lưu Ca làm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShiftManagementPage;
