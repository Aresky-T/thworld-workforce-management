import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Shield, SaveIcon, Search } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';

export const UserManagementPage = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states
  const [inputUsername, setInputUsername] = useState('');
  const [inputEmail, setInputEmail] = useState('');
  const [inputBranchCode, setInputBranchCode] = useState('');

  // Actual search query states
  const [searchUsername, setSearchUsername] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  const [searchBranchCode, setSearchBranchCode] = useState('');

  const handleSearch = () => {
    setSearchUsername(inputUsername);
    setSearchEmail(inputEmail);
    setSearchBranchCode(inputBranchCode);
    setPage(0);
  };

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  // Form states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'A' | 'D' | null>('A');
  const [branchId, setBranchId] = useState<string>('');

  // Fetch users list
  const { data: usersRes, isLoading } = useQuery({
    queryKey: ['usersList', page, size, searchUsername, searchEmail, searchBranchCode],
    queryFn: () =>
      api.auth.getAllUsers(
        {
          username: searchUsername || undefined,
          email: searchEmail || undefined,
          branchCode: searchBranchCode || undefined,
        },
        { page, size, sort: ['createdAt,DESC'] }
      ),
  });
  const usersResData = usersRes?.data?.data;
  const users = usersResData?.content || [];
  const pageData = {
    totalPages: usersResData?.totalPages || 1,
    totalElements: usersResData?.totalElements || 0,
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: api.auth.createUser,
    onSuccess: () => {
      toast.success('Thêm người dùng mới thành công!');
      queryClient.invalidateQueries({ queryKey: ['usersList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể tạo người dùng';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => api.auth.updateUser(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật thông tin người dùng thành công!');
      queryClient.invalidateQueries({ queryKey: ['usersList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.auth.deleteUser(id),
    onSuccess: () => {
      toast.success('Xóa người dùng thành công!');
      queryClient.invalidateQueries({ queryKey: ['usersList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingUser(null);
    setUsername('');
    setPassword('');
    setEmail('');
    setPhone('');
    setStatus('A');
    setBranchId('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: any) => {
    setEditingUser(user);
    setUsername(user.username || '');
    setPassword(''); // leave empty
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setStatus(user.status || 'A');
    setBranchId(user.branchId ? String(user.branchId) : '');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email) {
      toast.error('Vui lòng nhập tên tài khoản và email');
      return;
    }

    const payload: any = {
      username,
      email,
      phone,
      status,
      branchId: branchId ? Number(branchId) : null,
    };

    if (editingUser) {
      if (password) payload.password = password;
      updateMutation.mutate({ id: editingUser.id, payload });
    } else {
      if (!password) {
        toast.error('Mật khẩu là bắt buộc khi tạo tài khoản mới');
        return;
      }
      payload.password = password;
      createMutation.mutate(payload);
    }
  };

  const handleDelete = async (id: string, uname: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa tài khoản "${uname}"?`, {
      title: 'Xóa tài khoản',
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
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
          Quản lý người dùng (Users)
        </h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo người dùng mới</span>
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
            <label htmlFor="searchUsername">Tên đăng nhập</label>
            <div className="input-group">
              <input
                id="searchUsername"
                type="text"
                className="form-control"
                placeholder="Tìm theo tên đăng nhập..."
                value={inputUsername}
                onChange={(e) => setInputUsername(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group mb-0">
            <label htmlFor="searchEmail">Email</label>
            <div className="input-group">
              <input
                id="searchEmail"
                type="text"
                className="form-control"
                placeholder="Tìm theo email..."
                value={inputEmail}
                onChange={(e) => setInputEmail(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group mb-0">
            <label htmlFor="searchBranchCode">Mã chi nhánh</label>
            <div className="input-group">
              <input
                id="searchBranchCode"
                type="text"
                className="form-control"
                placeholder="Tìm theo mã chi nhánh..."
                value={inputBranchCode}
                onChange={(e) => setInputBranchCode(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group mb-0 flex-end">
            <button type="button" className="btn btn-primary" onClick={handleSearch}>
              <Search size={18} /> Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* Users table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Tên đăng nhập</th>
                <th>Email</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Người tạo</th>
                <th>Ngày sửa</th>
                <th>Người sửa</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách người dùng...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không tìm thấy người dùng nào khớp với bộ lọc.
                  </td>
                </tr>
              ) : (
                users.map((user: any, index: number) => {
                  const isActive = user.status === 'A';
                  return (
                    <tr key={user.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <strong className="d-flex align-items-center gap-1">
                          {user.username}
                          {user.username === 'admin' && (
                            <Shield size={12} className="text-primary" />
                          )}
                        </strong>
                      </td>
                      <td>{user.email || '-'}</td>
                      <td>
                        <span className={`badge ${isActive ? 'badge-success' : 'badge-secondary'}`}>
                          {isActive ? 'Hoạt động' : 'Ngừng hoạt động'}
                        </span>
                      </td>
                      <td>{user.createdAt ? new Date(user.createdAt).toLocaleString() : ''}</td>
                      <td>{user.createdBy || ''}</td>
                      <td>{user.modifiedAt ? new Date(user.modifiedAt).toLocaleString() : ''}</td>
                      <td>{user.modifiedBy || ''}</td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenEdit(user)}
                            className="btn btn-outline btn-sm"
                            title="Sửa"
                          >
                            <Edit2 size={12} /> Sửa
                          </button>
                          {user.username !== 'admin' && (
                            <button
                              onClick={() => handleDelete(user.id, user.username)}
                              className="btn btn-danger btn-sm"
                              title="Xóa"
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
                Trang {page + 1} / {pageData.totalPages} ({pageData.totalElements} tài khoản)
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

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay show" onClick={handleCloseModal}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingUser ? 'Cập nhật tài khoản' : 'Tạo tài khoản mới'}</h2>
              <button className="close-modal" onClick={handleCloseModal}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Tên đăng nhập</label>
                <input
                  type="text"
                  required
                  disabled={!!editingUser}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Tên tài khoản là duy nhất..."
                />
              </div>

              <div className="form-group">
                <label>Địa chỉ Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com..."
                />
              </div>

              {/* <div className="form-group">
                <label>Chi nhánh trực thuộc</label>
                <select
                  className="form-control"
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                >
                  <option value="">-- Tất cả chi nhánh (Quản trị hệ thống) --</option>
                  {branches.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.name} - ({b.code})
                    </option>
                  ))}
                </select>
              </div> */}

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

export default UserManagementPage;
