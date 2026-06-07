import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Calendar, Layers } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';

export const BranchManagementPage = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states
  const [inputCode, setInputCode] = useState('');
  const [inputName, setInputName] = useState('');
  const [inputStatus, setInputStatus] = useState('');

  // Actual search query states
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const handleSearch = () => {
    setFilterCode(inputCode);
    setFilterName(inputName);
    setFilterStatus(inputStatus);
    setPage(0);
  };

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<any>(null);
  const [activeModalTab, setActiveModalTab] = useState<'general' | 'shifts' | 'zones'>('general');

  // Sub-resource Modal states (for creating/editing shifts or zones inside branch config)
  const [isSubModalOpen, setIsSubModalOpen] = useState<'shift' | 'zone' | null>(null);
  const [editingSubResource, setEditingSubResource] = useState<any>(null);

  // Form states - Branch
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [level, setLevel] = useState<string>('BRA');
  const [locationId, setLocationId] = useState<string>('');
  const [status, setStatus] = useState<'A' | 'D' | null>('A');

  // Form states - Shift
  const [shiftCode, setShiftCode] = useState('');
  const [shiftName, setShiftName] = useState('');
  const [startTime, setStartTime] = useState('08:00:00');
  const [endTime, setEndTime] = useState('17:00:00');
  const [durationHours, setDurationHours] = useState<number>(8);
  const [shiftType, setShiftType] = useState<string>('REGULAR');
  const [breakMinutes, setBreakMinutes] = useState<number>(60);
  const [colorCode, setColorCode] = useState('#3b82f6');
  const [shiftStatus, setShiftStatus] = useState<'A' | 'D' | null>('A');

  // Form states - Zone
  const [zoneCode, setZoneCode] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [zoneCapacity, setZoneCapacity] = useState<number>(10);
  const [zoneDescription, setZoneDescription] = useState('');
  const [zoneStatus, setZoneStatus] = useState<'A' | 'D' | null>('A');

  // Fetch Locations for dropdown
  const { data: locationsRes } = useQuery({
    queryKey: ['locationsAll'],
    queryFn: () => api.common.getAllLocationsWithFilter({}, { page: 0, size: 100 }),
    enabled: isModalOpen,
  });

  const locationsResData = locationsRes?.data?.data;
  const locations = locationsResData?.content || [];

  // Fetch branches list
  const { data: branchesRes, isLoading } = useQuery({
    queryKey: ['branchesList', page, size, filterCode, filterName, filterStatus],
    queryFn: () =>
      api.common.getAllBranchesWithFilter(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
  });
  const branchesResData = branchesRes?.data?.data;
  const branches = branchesResData?.content || [];
  const pageData = branchesResData || { totalPages: 1, totalElements: 0 };

  // Fetch branch shifts (sub-resource)
  const { data: shiftsRes, refetch: refetchShifts } = useQuery({
    queryKey: ['branchShifts', editingBranch?.id],
    queryFn: () =>
      api.common.getAllShiftsWithFilter({ branchId: editingBranch.id }, { page: 0, size: 100 }),
    enabled: !!editingBranch?.id && activeModalTab === 'shifts',
  });
  const shiftsResData = shiftsRes?.data?.data;
  const branchShifts = shiftsResData?.content || [];

  // Fetch branch zones (sub-resource)
  const { data: zonesRes, refetch: refetchZones } = useQuery({
    queryKey: ['branchZones', editingBranch?.id],
    queryFn: () =>
      api.common.getAllZonesWithFilter({ branchId: editingBranch.id }, { page: 0, size: 100 }),
    enabled: !!editingBranch?.id && activeModalTab === 'zones',
  });
  const zonesResData = zonesRes?.data?.data;
  const branchZones = zonesResData?.content || [];

  // Branch Mutations
  const createMutation = useMutation({
    mutationFn: api.common.createBranch,
    onSuccess: () => {
      toast.success('Tạo chi nhánh thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchesList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể tạo chi nhánh';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateBranch(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật chi nhánh thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchesList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.common.deleteBranch,
    onSuccess: () => {
      toast.success('Xóa chi nhánh thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchesList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Shift Sub-resource Mutations
  const createShiftMutation = useMutation({
    mutationFn: api.common.createShift,
    onSuccess: () => {
      toast.success('Thêm ca trực thành công!');
      refetchShifts();
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể thêm ca';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  const updateShiftMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateShift(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật ca trực thành công!');
      refetchShifts();
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật ca';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  const deleteShiftMutation = useMutation({
    mutationFn: api.common.deleteShift,
    onSuccess: () => {
      toast.success('Xóa ca trực thành công!');
      refetchShifts();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa ca';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  // Zone Sub-resource Mutations
  const createZoneMutation = useMutation({
    mutationFn: api.common.createZone,
    onSuccess: () => {
      toast.success('Thêm khu vực thành công!');
      refetchZones();
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể thêm khu vực';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  const updateZoneMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateZone(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật khu vực thành công!');
      refetchZones();
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể cập nhật khu vực';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  const deleteZoneMutation = useMutation({
    mutationFn: api.common.deleteZone,
    onSuccess: () => {
      toast.success('Xóa khu vực thành công!');
      refetchZones();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa khu vực';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  // Handlers - Branch
  const handleOpenCreate = () => {
    setEditingBranch(null);
    setCode('');
    setName('');
    setLevel('BRA');
    setLocationId('');
    setStatus('A');
    setActiveModalTab('general');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (branch: any) => {
    setEditingBranch(branch);
    setCode(branch.code || '');
    setName(branch.name || '');
    setLevel(branch.level || 'BRA');
    setLocationId(branch.locationId ? String(branch.locationId) : '');
    setStatus(branch.status || 'A');
    setActiveModalTab('general');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !name) {
      toast.error('Vui lòng nhập mã và tên chi nhánh');
      return;
    }

    const payload = {
      code,
      name,
      level,
      locationId: locationId || undefined,
      status: status || undefined,
    };

    if (editingBranch) {
      updateMutation.mutate({ id: editingBranch.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = async (id: string, bcode: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa chi nhánh "${bcode}"?`, {
      title: 'Xóa chi nhánh',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  // Handlers - Shift Submodal
  const handleOpenCreateShift = () => {
    setEditingSubResource(null);
    setShiftCode('');
    setShiftName('');
    setStartTime('08:00:00');
    setEndTime('17:00:00');
    setDurationHours(8);
    setShiftType('REGULAR');
    setBreakMinutes(60);
    setColorCode('#3b82f6');
    setShiftStatus('A');
    setIsSubModalOpen('shift');
  };

  const handleOpenEditShift = (shift: any) => {
    setEditingSubResource(shift);
    setShiftCode(shift.code || '');
    setShiftName(shift.name || '');
    setStartTime(shift.startTime || '08:00:00');
    setEndTime(shift.endTime || '17:00:00');
    setDurationHours(shift.durationHours || 8);
    setShiftType(shift.shiftType || 'REGULAR');
    setBreakMinutes(shift.breakMinutes || 60);
    setColorCode(shift.colorCode || '#3b82f6');
    setShiftStatus(shift.status || 'A');
    setIsSubModalOpen('shift');
  };

  const handleShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftCode || !shiftName) {
      toast.error('Vui lòng điền mã và tên ca trực');
      return;
    }

    const payload = {
      code: shiftCode,
      name: shiftName,
      startTime: startTime.length === 5 ? `${startTime}:00` : startTime,
      endTime: endTime.length === 5 ? `${endTime}:00` : endTime,
      durationHours: Number(durationHours),
      shiftType,
      breakMinutes: Number(breakMinutes),
      colorCode,
      status: shiftStatus,
      branchId: editingBranch.id,
    };

    if (editingSubResource) {
      updateShiftMutation.mutate({ id: editingSubResource.id, payload });
    } else {
      createShiftMutation.mutate(payload);
    }
  };

  // Handlers - Zone Submodal
  const handleOpenCreateZone = () => {
    setEditingSubResource(null);
    setZoneCode('');
    setZoneName('');
    setZoneCapacity(10);
    setZoneDescription('');
    setZoneStatus('A');
    setIsSubModalOpen('zone');
  };

  const handleOpenEditZone = (zone: any) => {
    setEditingSubResource(zone);
    setZoneCode(zone.code || '');
    setZoneName(zone.name || '');
    setZoneCapacity(zone.capacity || 10);
    setZoneDescription(zone.description || '');
    setZoneStatus(zone.status || 'A');
    setIsSubModalOpen('zone');
  };

  const handleZoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneCode || !zoneName) {
      toast.error('Vui lòng nhập mã và tên khu vực');
      return;
    }

    const payload = {
      code: zoneCode,
      name: zoneName,
      capacity: Number(zoneCapacity),
      description: zoneDescription,
      status: zoneStatus,
      branchId: editingBranch.id,
    };

    if (editingSubResource) {
      updateZoneMutation.mutate({ id: editingSubResource.id, payload });
    } else {
      createZoneMutation.mutate(payload);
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
          Quản lý Chi nhánh (Branches)
        </h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo chi nhánh mới</span>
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
            <label htmlFor="filterBranchCode">Mã chi nhánh</label>
            <input
              id="filterBranchCode"
              type="text"
              className="form-control"
              placeholder="Tìm theo mã chi nhánh..."
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterBranchName">Tên chi nhánh</label>
            <input
              id="filterBranchName"
              type="text"
              className="form-control"
              placeholder="Tìm theo tên chi nhánh..."
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterBranchStatus">Trạng thái</label>
            <select
              id="filterBranchStatus"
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

      {/* Branches table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Mã (Code)</th>
                <th>Tên chi nhánh</th>
                <th>Cấp chi nhánh</th>
                <th>Địa bàn (Location)</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách chi nhánh...
                  </td>
                </tr>
              ) : branches.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không có chi nhánh nào phù hợp.
                  </td>
                </tr>
              ) : (
                branches.map((b: any, index: number) => {
                  const isActive = b.status === 'A';
                  return (
                    <tr key={b.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <code>{b.code}</code>
                      </td>
                      <td>
                        <strong>{b.name}</strong>
                      </td>
                      <td>
                        {b.level === 'HQT'
                          ? 'Trụ sở chính'
                          : b.level === 'REG'
                            ? 'Khu vực'
                            : b.level === 'BRA'
                              ? 'Chi nhánh'
                              : 'Phòng ban'}
                      </td>
                      <td>{b.locationName || <span className="text-muted">-</span>}</td>
                      <td>
                        <span className={`badge ${isActive ? 'badge-success' : 'badge-secondary'}`}>
                          {isActive ? 'Hoạt động' : 'Tạm dừng'}
                        </span>
                      </td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenEdit(b)}
                            className="btn btn-outline btn-sm"
                            title="Sửa & cấu hình ca/khu vực"
                          >
                            <Edit2 size={12} /> Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(b.id, b.code)}
                            className="btn btn-danger btn-sm"
                            title="Xóa chi nhánh"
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
            setPage={setPage}
            setSize={setSize}
            totalPages={pageData.totalPages}
            totalElements={pageData.totalElements}
          />
        )}
      </div>

      {/* Main configuration Modal */}
      {isModalOpen && (
        <div className="modal-overlay show" onClick={handleCloseModal}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingBranch ? `Cấu hình chi nhánh: ${code}` : 'Tạo chi nhánh mới'}</h2>
              <button className="close-modal" onClick={handleCloseModal}>
                &times;
              </button>
            </div>

            {/* Modal Tabs Header */}
            {editingBranch && (
              <div className="modal-tabs">
                <div
                  className={`modal-tab${activeModalTab === 'general' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('general')}
                >
                  Thông tin chung
                </div>
                <div
                  className={`modal-tab${activeModalTab === 'shifts' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('shifts')}
                >
                  <Calendar size={14} style={{ marginRight: '4px' }} /> Ca trực (
                  {branchShifts.length})
                </div>
                <div
                  className={`modal-tab${activeModalTab === 'zones' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('zones')}
                >
                  <Layers size={14} style={{ marginRight: '4px' }} /> Khu vực ({branchZones.length})
                </div>
              </div>
            )}

            {activeModalTab === 'general' && (
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Mã chi nhánh (Branch Code)</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingBranch}
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="E.g., BRANCH_A..."
                  />
                </div>

                <div className="form-group">
                  <label>Tên chi nhánh</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="E.g., Chi nhánh Hà Nội..."
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Địa bàn (Location)</label>
                    <select
                      className="form-control"
                      value={locationId}
                      onChange={(e) => setLocationId(e.target.value)}
                    >
                      <option value="">-- Chọn địa bàn --</option>
                      {locations.map((l: any) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Cấp chi nhánh (Branch Level)</label>
                    <select
                      className="form-control"
                      required
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                    >
                      <option value="HQT">HQT - Trụ sở chính</option>
                      <option value="REG">REG - Khu vực</option>
                      <option value="BRA">BRA - Chi nhánh</option>
                      <option value="DEP">DEP - Phòng ban</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Trạng thái hoạt động</label>
                  <select
                    className="form-control"
                    value={status || ''}
                    onChange={(e) => setStatus(e.target.value as any)}
                  >
                    <option value="">-- Chọn trạng thái --</option>
                    <option value="A">Hoạt động</option>
                    <option value="D">Ngừng hoạt động</option>
                  </select>
                </div>

                <div className="modal-footer mt-4 pt-3 border-top">
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="btn btn-primary w-100"
                  >
                    Lưu chi nhánh
                  </button>
                </div>
              </form>
            )}

            {activeModalTab === 'shifts' && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-semibold">Danh sách ca trực làm việc của chi nhánh</span>
                  <button
                    type="button"
                    onClick={handleOpenCreateShift}
                    className="btn btn-primary btn-sm"
                  >
                    + Tạo ca trực mới
                  </button>
                </div>

                <div className="table-container" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Mã ca</th>
                        <th>Tên ca trực</th>
                        <th>Thời gian</th>
                        <th>Số giờ</th>
                        <th>Loại ca</th>
                        <th>Trạng thái</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {branchShifts.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center text-muted py-3">
                            Chưa cấu hình ca trực nào.
                          </td>
                        </tr>
                      ) : (
                        branchShifts.map((shift: any) => (
                          <tr key={shift.id}>
                            <td>
                              <code>{shift.code}</code>
                            </td>
                            <td>
                              <span
                                className="badge text-white"
                                style={{
                                  background: shift.colorCode || '#3b82f6',
                                  borderRadius: '4px',
                                }}
                              >
                                {shift.name}
                              </span>
                            </td>
                            <td>
                              <small>
                                {shift.startTime?.slice(0, 5)} - {shift.endTime?.slice(0, 5)}
                              </small>
                            </td>
                            <td>{shift.durationHours}h</td>
                            <td>
                              <small>{shift.shiftType}</small>
                            </td>
                            <td>
                              <span
                                className={`badge ${shift.status === 'A' ? 'badge-success' : 'badge-secondary'}`}
                              >
                                {shift.status === 'A' ? 'Hoạt động' : 'Ngừng hoạt động'}
                              </span>
                            </td>
                            <td>
                              <div
                                className="cell-actions"
                                style={{ display: 'flex', gap: '0.25rem' }}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditShift(shift)}
                                  className="btn btn-outline btn-sm"
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const confirm = await showConfirm('Xóa ca trực này?', {
                                      title: 'Xóa ca trực',
                                      confirmText: 'Xác nhận xóa',
                                      cancelText: 'Quay lại',
                                      type: 'danger',
                                    });
                                    if (confirm) {
                                      deleteShiftMutation.mutate(shift.id);
                                    }
                                  }}
                                  className="btn btn-danger btn-sm"
                                  disabled={deleteShiftMutation.isPending}
                                >
                                  Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeModalTab === 'zones' && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-semibold">Các khu vực làm việc (Phân xưởng/Vùng)</span>
                  <button
                    type="button"
                    onClick={handleOpenCreateZone}
                    className="btn btn-primary btn-sm"
                  >
                    + Tạo khu vực mới
                  </button>
                </div>

                <div className="table-container" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Mã vùng</th>
                        <th>Tên khu vực</th>
                        <th>Sức chứa tối đa</th>
                        <th>Mô tả</th>
                        <th>Trạng thái</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {branchZones.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center text-muted py-3">
                            Chưa cấu hình khu vực nào.
                          </td>
                        </tr>
                      ) : (
                        branchZones.map((zone: any) => (
                          <tr key={zone.id}>
                            <td>
                              <code>{zone.code}</code>
                            </td>
                            <td>
                              <strong>{zone.name}</strong>
                            </td>
                            <td>{zone.capacity} nhân sự</td>
                            <td>{zone.description || '-'}</td>
                            <td>
                              <span
                                className={`badge ${zone.status === 'A' ? 'badge-success' : 'badge-secondary'}`}
                              >
                                {zone.status === 'A' ? 'Hoạt động' : 'Ngừng hoạt động'}
                              </span>
                            </td>
                            <td>
                              <div
                                className="cell-actions"
                                style={{ display: 'flex', gap: '0.25rem' }}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditZone(zone)}
                                  className="btn btn-outline btn-sm"
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const confirm = await showConfirm('Xóa khu vực này?', {
                                      title: 'Xóa khu vực',
                                      confirmText: 'Xác nhận xóa',
                                      cancelText: 'Quay lại',
                                      type: 'danger',
                                    });
                                    if (confirm) {
                                      deleteZoneMutation.mutate(zone.id);
                                    }
                                  }}
                                  className="btn btn-danger btn-sm"
                                  disabled={deleteZoneMutation.isPending}
                                >
                                  Xóa
                                </button>
                              </div>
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
        </div>
      )}

      {/* Submodal for creating/editing Branch Shifts */}
      {isSubModalOpen === 'shift' && (
        <div
          className="modal-overlay show"
          style={{ zIndex: 1100 }}
          onClick={() => setIsSubModalOpen(null)}
        >
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {editingSubResource ? 'Sửa thông tin ca trực' : 'Tạo ca trực mới cho chi nhánh'}
              </h2>
              <button className="close-modal" onClick={() => setIsSubModalOpen(null)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleShiftSubmit}>
              <div className="form-group">
                <label>Mã ca trực (Ví dụ: HC, CA_1)</label>
                <input
                  type="text"
                  required
                  disabled={!!editingSubResource}
                  value={shiftCode}
                  onChange={(e) => setShiftCode(e.target.value.toUpperCase())}
                />
              </div>

              <div className="form-group">
                <label>Tên ca trực</label>
                <input
                  type="text"
                  required
                  value={shiftName}
                  onChange={(e) => setShiftName(e.target.value)}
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
                  <label>Thời lượng (Giờ)</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={durationHours}
                    onChange={(e) => setDurationHours(Number(e.target.value))}
                  />
                </div>
                <div className="form-group">
                  <label>Thời gian nghỉ (Phút)</label>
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
                  <label>Màu hiển thị lịch</label>
                  <input
                    type="color"
                    value={colorCode}
                    onChange={(e) => setColorCode(e.target.value)}
                    style={{ height: '38px', padding: '2px', cursor: 'pointer' }}
                  />
                </div>
                <div className="form-group">
                  <label>Trạng thái</label>
                  <select
                    className="form-control"
                    value={shiftStatus || ''}
                    onChange={(e) => setShiftStatus(e.target.value as any)}
                  >
                    <option value="">-- Chọn trạng thái --</option>
                    <option value="A">Hoạt động</option>
                    <option value="D">Ngừng hoạt động</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  disabled={createShiftMutation.isPending || updateShiftMutation.isPending}
                  className="btn btn-primary w-100"
                >
                  Lưu ca trực
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submodal for creating/editing Branch Zones */}
      {isSubModalOpen === 'zone' && (
        <div
          className="modal-overlay show"
          style={{ zIndex: 1100 }}
          onClick={() => setIsSubModalOpen(null)}
        >
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {editingSubResource ? 'Sửa thông tin khu vực' : 'Tạo khu vực mới cho chi nhánh'}
              </h2>
              <button className="close-modal" onClick={() => setIsSubModalOpen(null)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleZoneSubmit}>
              <div className="form-group">
                <label>Mã khu vực (Ví dụ: Z_A, ZONE_1)</label>
                <input
                  type="text"
                  required
                  disabled={!!editingSubResource}
                  value={zoneCode}
                  onChange={(e) => setZoneCode(e.target.value.toUpperCase())}
                />
              </div>

              <div className="form-group">
                <label>Tên khu vực</label>
                <input
                  type="text"
                  required
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  placeholder="Ví dụ: Phân xưởng A, Kho hàng..."
                />
              </div>

              <div className="form-group">
                <label>Sức chứa tối đa (Người / ca trực)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={zoneCapacity}
                  onChange={(e) => setZoneCapacity(Number(e.target.value))}
                />
              </div>

              <div className="form-group">
                <label>Mô tả chi tiết</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={zoneDescription}
                  onChange={(e) => setZoneDescription(e.target.value)}
                  placeholder="Mô tả chức năng khu vực..."
                />
              </div>

              <div className="form-group">
                <label>Trạng thái</label>
                <select
                  className="form-control"
                  value={zoneStatus || ''}
                  onChange={(e) => setZoneStatus(e.target.value as any)}
                >
                  <option value="">-- Chọn trạng thái --</option>
                  <option value="A">Hoạt động</option>
                  <option value="D">Ngừng hoạt động</option>
                </select>
              </div>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  disabled={createZoneMutation.isPending || updateZoneMutation.isPending}
                  className="btn btn-primary w-100"
                >
                  Lưu khu vực
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BranchManagementPage;
