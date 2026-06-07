import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Layers } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import { formatDateTimeVi } from '@/utils/dateHelper';

export const ZoneManagementPage = () => {
  const { activeBranchId } = useAuthStore();
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);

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
  const [editingZone, setEditingZone] = useState<any>(null);

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState<number>(10);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'A' | 'D'>('A');

  // Fetch zones list for active branch
  const { data: zonesRes, isLoading } = useQuery({
    queryKey: [
      'branchZonesManager',
      activeBranchId,
      page,
      size,
      filterCode,
      filterName,
      filterStatus,
    ],
    queryFn: () =>
      api.common.getAllZonesWithFilter(
        {
          branchId: activeBranchId,
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
    enabled: !!activeBranchId,
  });
  const zonesResData = zonesRes?.data?.data;
  const zones = zonesResData?.content || [];
  const pageData = {
    totalPages: zonesResData?.totalPages || 1,
    totalElements: zonesResData?.totalElements || 0,
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: api.common.createZone,
    onSuccess: () => {
      toast.success('Thêm khu vực làm việc thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchZonesManager'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể tạo khu vực';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateZone(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật khu vực làm việc thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchZonesManager'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.common.deleteZone,
    onSuccess: () => {
      toast.success('Xóa khu vực làm việc thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchZonesManager'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingZone(null);
    setCode('');
    setName('');
    setCapacity(10);
    setDescription('');
    setStatus('A');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (zone: any) => {
    setEditingZone(zone);
    setCode(zone.code || '');
    setName(zone.name || '');
    setCapacity(zone.capacity || 10);
    setDescription(zone.description || '');
    setStatus(zone.status || 'A');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !name) {
      toast.error('Vui lòng nhập mã và tên khu vực');
      return;
    }

    if (!activeBranchId) {
      toast.error('Thiếu mã chi nhánh hoạt động');
      return;
    }

    const payload = {
      code,
      name,
      capacity: Number(capacity),
      description,
      status,
      branchId: activeBranchId,
    };

    if (editingZone) {
      updateMutation.mutate({ id: editingZone.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = async (id: string, zcode: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa khu vực làm việc "${zcode}"?`, {
      title: 'Xóa khu vực làm việc',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="tab-pane active">
      {/* Top action bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Quản lý Khu vực (Zones)</h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo khu vực mới</span>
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
            <label htmlFor="filterZoneCode">Mã khu vực</label>
            <input
              id="filterZoneCode"
              type="text"
              className="form-control"
              placeholder="Tìm theo mã khu vực..."
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterZoneName">Tên khu vực</label>
            <input
              id="filterZoneName"
              type="text"
              className="form-control"
              placeholder="Tìm theo tên khu vực..."
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterZoneStatus">Trạng thái</label>
            <select
              id="filterZoneStatus"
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

      {/* Zones table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Mã khu vực</th>
                <th>Tên khu vực làm việc</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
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
                    Đang tải danh sách khu vực...
                  </td>
                </tr>
              ) : zones.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không tìm thấy khu vực nào cho chi nhánh này.
                  </td>
                </tr>
              ) : (
                zones.map((zone, index) => {
                  const isActive = zone.status === 'A';
                  return (
                    <tr key={zone.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <code>{zone.code}</code>
                      </td>
                      <td>
                        <strong className="d-flex align-items-center gap-3">
                          <Layers size={14} className="text-primary" /> {zone.name}
                        </strong>
                      </td>
                      <td>
                        <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
                          {isActive ? 'Hoạt động' : 'Tạm dừng'}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-outline">
                          {formatDateTimeVi(zone.createdAt || '')}
                        </span>
                      </td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenEdit(zone)}
                            className="btn btn-outline btn-sm"
                            title="Sửa khu vực"
                          >
                            <Edit2 size={12} /> Sửa
                          </button>
                          <button
                            onClick={() => zone.id && handleDelete(zone.id, zone.code || '')}
                            className="btn btn-danger btn-sm"
                            title="Xóa khu vực"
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
              <h2>{editingZone ? 'Chỉnh sửa khu vực làm việc' : 'Tạo khu vực làm việc mới'}</h2>
              <button className="close-modal" onClick={handleCloseModal}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Mã khu vực (Ví dụ: Z_A, ZONE_1)</label>
                <input
                  type="text"
                  required
                  disabled={!!editingZone}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Mã vùng..."
                />
              </div>

              <div className="form-group">
                <label>Tên khu vực</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Phân xưởng A, Kho hàng..."
                />
              </div>

              <div className="form-group">
                <label>Sức chứa nhân viên tối đa / ca trực</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  placeholder="Nhập số lượng người tối đa..."
                />
              </div>

              <div className="form-group">
                <label>Mô tả chi tiết</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Vị trí địa lý, nhiệm vụ..."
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

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="btn btn-primary w-100"
                >
                  Lưu Khu vực
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ZoneManagementPage;
