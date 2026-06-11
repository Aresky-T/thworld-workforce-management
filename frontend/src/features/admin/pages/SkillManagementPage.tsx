import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, SaveIcon, Search } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import { formatDateTimeVi } from '@/utils/dateHelper';

export const SkillManagementPage = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states for filters
  const [inputCode, setInputCode] = useState('');
  const [inputName, setInputName] = useState('');
  const [inputStatus, setInputStatus] = useState('');

  // Active query parameters (updated only on clicking "Tìm kiếm")
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [isOpen, setIsOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<any>(null);

  // Form input states
  const [skillCode, setSkillCode] = useState('');
  const [skillName, setSkillName] = useState('');
  const [skillDesc, setSkillDesc] = useState('');
  const [skillStatus, setSkillStatus] = useState<'A' | 'D'>('A');

  // Query: Fetch skills list
  const { data: skillsRes, isLoading } = useQuery({
    queryKey: ['skillsManagerList', page, size, filterCode, filterName, filterStatus],
    queryFn: () =>
      api.common.getAllSkillsWithFilter(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
  });

  const skillsData = skillsRes?.data?.data;
  const skillsList = skillsData?.content || [];
  const totalPages = skillsData?.totalPages || 0;
  const totalElements = skillsData?.totalElements || 0;

  // Mutations
  const createMutation = useMutation({
    mutationFn: api.common.createSkill,
    onSuccess: () => {
      toast.success('Thêm kỹ năng mới thành công!');
      queryClient.invalidateQueries({ queryKey: ['skillsManagerList'] });
      handleClose();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error?.message || err.message || 'Lỗi thêm kỹ năng');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateSkill(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật thông tin kỹ năng thành công!');
      queryClient.invalidateQueries({ queryKey: ['skillsManagerList'] });
      handleClose();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error?.message || err.message || 'Lỗi cập nhật kỹ năng');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.common.deleteSkill,
    onSuccess: () => {
      toast.success('Đã xóa kỹ năng thành công!');
      queryClient.invalidateQueries({ queryKey: ['skillsManagerList'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error?.message || err.message || 'Lỗi xóa kỹ năng');
    },
  });

  // Action handlers
  const handleSearch = () => {
    setFilterCode(inputCode);
    setFilterName(inputName);
    setFilterStatus(inputStatus);
    setPage(0);
  };

  const handleOpenCreate = () => {
    setEditingSkill(null);
    setSkillCode('');
    setSkillName('');
    setSkillDesc('');
    setSkillStatus('A');
    setIsOpen(true);
  };

  const handleOpenEdit = (skill: any) => {
    setEditingSkill(skill);
    setSkillCode(skill.code || '');
    setSkillName(skill.name || '');
    setSkillDesc(skill.description || '');
    setSkillStatus(skill.status || 'A');
    setIsOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa kỹ năng "${name}"?`, {
      title: 'Xóa kỹ năng',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setEditingSkill(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSkill) {
      updateMutation.mutate({
        id: editingSkill.id,
        payload: {
          name: skillName,
          description: skillDesc || undefined,
          status: skillStatus,
        },
      });
    } else {
      createMutation.mutate({
        code: skillCode,
        name: skillName,
        description: skillDesc || undefined,
      });
    }
  };

  return (
    <div className="tab-pane active">
      {/* Header bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Quản lý Kỹ năng (Skills)</h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-1"
        >
          <Plus size={16} /> <span>Thêm kỹ năng</span>
        </button>
      </div>

      {/* Search filters panel */}
      <div className="glass-panel search-panel mb-3">
        <div className="search-grid">
          <div className="form-group">
            <label htmlFor="filterSkillCode">Mã kỹ năng</label>
            <input
              type="text"
              id="filterSkillCode"
              className="form-control"
              placeholder="Tìm theo mã..."
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="filterSkillName">Tên kỹ năng</label>
            <input
              type="text"
              id="filterSkillName"
              className="form-control"
              placeholder="Tìm theo tên..."
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="filterSkillStatus">Trạng thái</label>
            <select
              id="filterSkillStatus"
              className="form-control"
              value={inputStatus}
              onChange={(e) => setInputStatus(e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="A">Hoạt động</option>
              <option value="D">Ngừng hoạt động</option>
            </select>
          </div>
          <div className="form-group flex-end">
            <button onClick={handleSearch} className="btn btn-primary">
              <Search size={18} /> Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* Skills list table */}
      <div className="glass-panel">
        <div className="table-container">
          {isLoading ? (
            <div className="text-center py-5 text-muted">Đang tải danh sách kỹ năng...</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Mã kỹ năng</th>
                  <th>Tên kỹ năng</th>
                  <th>Trạng thái</th>
                  <th>Ngày tạo</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {skillsList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-state">
                      Không tìm thấy kỹ năng nào.
                    </td>
                  </tr>
                ) : (
                  skillsList.map((skill, index) => {
                    const isActive = skill.status === 'A' || skill.status === 'ACTIVE';
                    return (
                      <tr key={skill.id}>
                        <td>{page * size + index + 1}</td>
                        <td>
                          <strong>{skill.code}</strong>
                        </td>
                        <td>{skill.name}</td>
                        <td>
                          <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
                            {isActive ? 'Hoạt động' : 'Ngừng hoạt động'}
                          </span>
                        </td>
                        <td>
                          <span className="badge badge-outline">
                            {formatDateTimeVi(skill.createdAt || '')}
                          </span>
                        </td>
                        <td className="cell-actions">
                          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              onClick={() => handleOpenEdit(skill)}
                              className="btn btn-outline btn-sm"
                              title="Sửa"
                            >
                              <Edit2 size={14} /> Sửa
                            </button>
                            <button
                              onClick={() => skill.id && handleDelete(skill.id, skill.name || '')}
                              className="btn btn-danger btn-sm"
                              title="Xóa"
                            >
                              <Trash2 size={14} /> Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <Pagination
            page={page}
            size={size}
            totalPages={totalPages}
            totalElements={totalElements}
            setPage={setPage}
            setSize={setSize}
          />
        )}
      </div>

      {/* Create / Edit Modal */}
      {isOpen && (
        <div className="modal-overlay show" onClick={handleClose}>
          <div
            className="modal-container"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '500px' }}
          >
            <div className="modal-header">
              <h2>{editingSkill ? 'Chỉnh sửa Kỹ năng' : 'Thêm mới Kỹ năng'}</h2>
              <button className="close-modal" onClick={handleClose}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="skillFormCode">Mã kỹ năng</label>
                <input
                  type="text"
                  id="skillFormCode"
                  required
                  disabled={!!editingSkill}
                  placeholder="Ví dụ: SKILL_SECURITY"
                  pattern="^[a-zA-Z0-9_]+$"
                  value={skillCode}
                  onChange={(e) => setSkillCode(e.target.value)}
                />
                <small className="text-muted d-block mt-1">
                  Chỉ nhập chữ cái, số và dấu gạch dưới.
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="skillFormName">Tên kỹ năng</label>
                <input
                  type="text"
                  id="skillFormName"
                  required
                  placeholder="Ví dụ: Bảo vệ an ninh"
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="skillFormDesc">Mô tả</label>
                <textarea
                  id="skillFormDesc"
                  rows={3}
                  placeholder="Mô tả kỹ năng (không bắt buộc)..."
                  value={skillDesc}
                  onChange={(e) => setSkillDesc(e.target.value)}
                  className="form-control"
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '8px',
                    border: '1px solid var(--surface-border)',
                    background: 'rgba(255,255,255,0.03)',
                    color: 'var(--text-main)',
                  }}
                />
              </div>

              {editingSkill && (
                <div className="form-group">
                  <label htmlFor="skillFormStatus">Trạng thái</label>
                  <select
                    id="skillFormStatus"
                    className="form-control"
                    value={skillStatus}
                    onChange={(e) => setSkillStatus(e.target.value as 'A' | 'D')}
                  >
                    <option value="A">Hoạt động</option>
                    <option value="D">Ngừng hoạt động</option>
                  </select>
                </div>
              )}

              <div className="modal-footer mt-4 pt-3 border-top">
                <button type="submit" className="btn btn-primary">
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
export default SkillManagementPage;
