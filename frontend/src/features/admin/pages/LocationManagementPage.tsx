import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, MapPin, SaveIcon, Search } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';

const normalizeText = (text: string) => {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
};

export const LocationManagementPage = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states
  const [inputName, setInputName] = useState('');
  const [inputLevel, setInputLevel] = useState('');

  // Actual search query states
  const [filterName, setFilterName] = useState('');
  const [filterLevel, setFilterLevel] = useState('');

  const handleSearch = () => {
    setFilterName(inputName);
    setFilterLevel(inputLevel);
    setPage(0);
  };

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<any>(null);

  // Form states
  const [nameVn, setNameVn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [level, setLevel] = useState('PRO');
  const [parentId, setParentId] = useState<string>('');

  // Fetch locations list
  const { data: locationsRes, isLoading } = useQuery({
    queryKey: ['locationsList', page, size, filterName, filterLevel],
    queryFn: () =>
      api.common.getAllLocationsWithFilter(
        { nameVn: filterName || undefined, level: filterLevel || undefined },
        { page, size, sort: ['createdAt,desc'] }
      ),
  });
  const locationsResData = locationsRes?.data?.data;
  const locations = locationsResData?.content || [];
  const pageData = {
    totalPages: locationsResData?.totalPages || 1,
    totalElements: locationsResData?.totalElements || 0,
  };

  // Fetch parent locations (all locations without pagination for dropdown)
  const { data: parentLocationsRes } = useQuery({
    queryKey: ['locationsParentAll'],
    queryFn: () => api.common.getAllLocationsWithFilter({}, { page: 0, size: 200 }),
    enabled: isModalOpen,
  });

  const parentLocations = parentLocationsRes?.data?.data?.content || [];

  // Mutations
  const createMutation = useMutation({
    mutationFn: api.common.createLocation,
    onSuccess: () => {
      toast.success('Thêm địa điểm mới thành công!');
      queryClient.invalidateQueries({ queryKey: ['locationsList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể tạo địa điểm';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateLocation(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật địa điểm thành công!');
      queryClient.invalidateQueries({ queryKey: ['locationsList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.common.deleteLocation(id),
    onSuccess: () => {
      toast.success('Xóa địa điểm thành công!');
      queryClient.invalidateQueries({ queryKey: ['locationsList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingLocation(null);
    setNameVn('');
    setNameEn('');
    setLevel('PRO');
    setParentId('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (loc: any) => {
    setEditingLocation(loc);
    setNameVn(loc.nameVn || '');
    setNameEn(loc.nameEn || '');
    setLevel(loc.level || 'PRO');
    setParentId(loc.parent?.id ? String(loc.parent.id) : '');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameVn || !nameEn) {
      toast.error('Vui lòng nhập tên địa điểm tiếng Việt và tiếng Anh');
      return;
    }

    const payload = {
      nameVn,
      nameEn,
      nameNormalized: normalizeText(nameVn),
      level,
      parentId: parentId || undefined,
    };

    if (editingLocation) {
      updateMutation.mutate({ id: editingLocation.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = async (id: string, nameVn: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa địa điểm "${nameVn}"?`, {
      title: 'Xóa địa điểm',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  const getLevelLabel = (lvl: string) => {
    switch (lvl) {
      case 'CTR':
        return 'Quốc gia';
      case 'PRO':
        return 'Tỉnh';
      case 'CTY':
        return 'Thành phố';
      case 'DIS':
        return 'Quận/Huyện';
      case 'WAR':
        return 'Phường/Xã';
      case 'STR':
        return 'Đường phố';
      case 'HOU':
        return 'Chi tiết (HOU)';
      default:
        return lvl;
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
          Quản lý Địa điểm (Locations)
        </h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo địa điểm mới</span>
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
            <label htmlFor="filterLocationName">Tên địa điểm (Tiếng Việt)</label>
            <input
              id="filterLocationName"
              type="text"
              className="form-control"
              placeholder="Tìm theo tên..."
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterLocationLevel">Cấp địa điểm</label>
            <select
              id="filterLocationLevel"
              className="form-control"
              value={inputLevel}
              onChange={(e) => setInputLevel(e.target.value)}
            >
              <option value="">Tất cả cấp</option>
              <option value="CTR">Quốc gia (CTR)</option>
              <option value="PRO">Tỉnh (PRO)</option>
              <option value="CTY">Thành phố (CTY)</option>
              <option value="DIS">Quận/Huyện (DIS)</option>
              <option value="WAR">Phường/Xã (WAR)</option>
              <option value="STR">Đường phố (STR)</option>
              <option value="HOU">Chi tiết (HOU)</option>
            </select>
          </div>
          <div className="form-group mb-0 flex-end">
            <button type="button" className="btn btn-primary" onClick={handleSearch}>
              <Search size={18} /> Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* Locations table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Tên tiếng Việt</th>
                <th>Tên tiếng Anh</th>
                <th>Cấp địa điểm</th>
                <th>Địa bàn cha</th>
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
                    Đang tải danh sách địa điểm...
                  </td>
                </tr>
              ) : locations.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không có địa điểm nào khớp với bộ lọc.
                  </td>
                </tr>
              ) : (
                locations.map((loc: any, index: number) => {
                  return (
                    <tr key={loc.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <strong>{loc.nameVn}</strong>
                      </td>
                      <td>{loc.nameEn}</td>
                      <td>
                        <span className="badge bg-secondary">{getLevelLabel(loc.level)}</span>
                      </td>
                      <td>
                        {loc.parent ? (
                          <span className="d-inline-flex align-items-center gap-1">
                            <MapPin size={12} className="text-primary" /> {loc.parent.nameVn}
                          </span>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenEdit(loc)}
                            className="btn btn-outline btn-sm"
                            title="Sửa thông tin địa điểm"
                          >
                            <Edit2 size={12} /> Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(loc.id, loc.nameVn)}
                            className="btn btn-danger btn-sm"
                            title="Xóa địa điểm"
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

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay show" onClick={handleCloseModal}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingLocation ? 'Chỉnh sửa thông tin địa điểm' : 'Thêm địa điểm mới'}</h2>
              <button className="close-modal" onClick={handleCloseModal}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Tên tiếng Việt (nameVn)</label>
                <input
                  type="text"
                  required
                  value={nameVn}
                  onChange={(e) => setNameVn(e.target.value)}
                  placeholder="Ví dụ: Hà Nội, TP.HCM..."
                />
              </div>

              <div className="form-group">
                <label>Tên tiếng Anh (nameEn)</label>
                <input
                  type="text"
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="Ví dụ: Ha Noi, Ho Chi Minh City..."
                />
              </div>

              <div className="form-group">
                <label>Cấp địa điểm (Level)</label>
                <select
                  className="form-control"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  <option value="CTR">Quốc gia (CTR)</option>
                  <option value="PRO">Tỉnh (PRO)</option>
                  <option value="CTY">Thành phố (CTY)</option>
                  <option value="DIS">Quận/Huyện (DIS)</option>
                  <option value="WAR">Phường/Xã (WAR)</option>
                  <option value="STR">Đường phố (STR)</option>
                  <option value="HOU">Chi tiết (HOU)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Thuộc địa điểm (Địa bàn cha)</label>
                <select
                  className="form-control"
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                >
                  <option value="">-- Không có (Địa bàn gốc) --</option>
                  {parentLocations
                    .filter((l: any) => !editingLocation || l.id !== editingLocation.id)
                    .map((l: any) => (
                      <option key={l.id} value={l.id}>
                        {l.nameVn} ({getLevelLabel(l.level)})
                      </option>
                    ))}
                </select>
              </div>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="btn btn-primary"
                >
                  <SaveIcon size={18} /> Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LocationManagementPage;
