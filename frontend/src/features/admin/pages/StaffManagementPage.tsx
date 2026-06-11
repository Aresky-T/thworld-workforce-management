import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, SaveIcon, Search } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import { formatDateTimeVi } from '@/utils/dateHelper';
import type { StaffResponse } from '@/types/staff.types';

export const StaffManagementPage = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states
  const [inputBranchId, setInputBranchId] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [inputFullName, setInputFullName] = useState('');
  const [inputEmail, setInputEmail] = useState('');
  const [inputPhone, setInputPhone] = useState('');
  const [inputStatus, setInputStatus] = useState('');
  const [inputPositionId, setInputPositionId] = useState('');

  // Actual search query states
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterCode, setFilterCode] = useState('');
  const [filterFullName, setFilterFullName] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterPhone, setFilterPhone] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPositionId, setFilterPositionId] = useState('');

  const handleSearch = () => {
    setFilterBranchId(inputBranchId);
    setFilterCode(inputCode);
    setFilterFullName(inputFullName);
    setFilterEmail(inputEmail);
    setFilterPhone(inputPhone);
    setFilterStatus(inputStatus);
    setFilterPositionId(inputPositionId);
    setPage(0);
  };

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [activeModalTab, setActiveModalTab] = useState<'general' | 'contracts' | 'account'>('general');

  // Sub-resource Modal states (for creating/editing contracts)
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<any>(null);

  // Form states - Staff
  const [fullName, setFullName] = useState('');
  const [fullNameNormalized, setFullNameNormalized] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | 'O' | null>(null);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [positionId, setPositionId] = useState<string>('');
  const [status, setStatus] = useState<'A' | 'D' | null>('A');
  const [formBranchId, setFormBranchId] = useState<string>('');

  // Form states - Contract
  const [contractType, setContractType] = useState('FULL_TIME');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [minHoursPerWeek, setMinHoursPerWeek] = useState<number>(30);
  const [maxHoursPerWeek, setMaxHoursPerWeek] = useState<number>(48);

  // Fetch Branches for dropdown
  const { data: branchesRes } = useQuery({
    queryKey: ['activeBranchesAllForStaff'],
    queryFn: () => api.common.getAllBranchesWithFilter({ status: 'A' }, { page: 0, size: 1000 }),
  });
  const branches = branchesRes?.data?.data?.content || [];

  // Fetch Positions for dropdown
  const { data: positionsRes } = useQuery({
    queryKey: ['positionsAllForStaff'],
    queryFn: () => api.common.getAllPositions(100),
  });
  const positions = positionsRes?.data?.data?.content || [];

  // Fetch staff list with filters
  const { data: staffsRes, isLoading } = useQuery({
    queryKey: [
      'adminStaffsList',
      filterBranchId,
      page,
      size,
      filterCode,
      filterFullName,
      filterEmail,
      filterPhone,
      filterStatus,
      filterPositionId,
    ],
    queryFn: () =>
      api.common.getAllStaffsWithFilter(
        {
          branchId: filterBranchId || undefined,
          code: filterCode || undefined,
          fullName: filterFullName || undefined,
          email: filterEmail || undefined,
          phone: filterPhone || undefined,
          status: filterStatus || undefined,
          positionId: filterPositionId || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
  });
  const staffs = staffsRes?.data?.data?.content || [];
  const pageData = staffsRes?.data?.data || { totalElements: 0, totalPages: 0 };

  // Fetch contracts of editing staff
  const { data: contractsRes, refetch: refetchContracts } = useQuery({
    queryKey: ['staffContracts', editingStaff?.id],
    queryFn: () => api.common.getStaffContracts(editingStaff.id),
    enabled: !!editingStaff?.id && activeModalTab === 'contracts',
  });
  const contracts = contractsRes?.data?.data?.content || [];

  // Staff Mutations
  const createMutation = useMutation({
    mutationFn: api.common.createStaff,
    onSuccess: () => {
      toast.success('Thêm nhân sự mới thành công!');
      queryClient.invalidateQueries({ queryKey: ['adminStaffsList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể thêm nhân sự';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateStaff(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật nhân sự thành công!');
      queryClient.invalidateQueries({ queryKey: ['adminStaffsList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.common.deleteStaff,
    onSuccess: () => {
      toast.success('Xóa nhân sự thành công!');
      queryClient.invalidateQueries({ queryKey: ['adminStaffsList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Contract Mutations
  const createContractMutation = useMutation({
    mutationFn: api.common.createContract,
    onSuccess: () => {
      toast.success('Ký hợp đồng lao động thành công!');
      refetchContracts();
      setIsContractModalOpen(false);
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể ký hợp đồng';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateContractMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateContract(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật hợp đồng thành công!');
      refetchContracts();
      setIsContractModalOpen(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể cập nhật hợp đồng';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteContractMutation = useMutation({
    mutationFn: api.common.deleteContract,
    onSuccess: () => {
      toast.success('Hủy bỏ hợp đồng thành công!');
      refetchContracts();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể hủy hợp đồng';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers - Staff
  const handleOpenCreate = () => {
    setEditingStaff(null);
    setFullName('');
    setFullNameNormalized('');
    setEmail('');
    setPhone('');
    setGender('M');
    setDateOfBirth('');
    setAddress('');
    setPositionId('');
    setStatus('A');
    setFormBranchId(filterBranchId);
    setActiveModalTab('general');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (staff: StaffResponse) => {
    setEditingStaff(staff);
    setFullName(staff.fullName);
    setFullNameNormalized(staff.fullNameNormalized);
    setEmail(staff.email || '');
    setPhone(staff.phone || '');
    setGender(staff.gender);
    setDateOfBirth(staff.dateOfBirth || '');
    setAddress(staff.address || '');
    setPositionId(staff.positionId ? String(staff.positionId) : '');
    setStatus(staff.status);
    setFormBranchId(staff.branchId ? String(staff.branchId) : '');
    setActiveModalTab('general');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email) {
      toast.error('Họ tên và email là bắt buộc');
      return;
    }

    if (!formBranchId) {
      toast.error('Vui lòng chọn chi nhánh');
      return;
    }

    const payload = {
      fullName,
      email,
      phone,
      gender,
      dateOfBirth,
      address,
      positionId: positionId || null,
      status: status,
      branchId: formBranchId,
    };

    if (editingStaff) {
      updateMutation.mutate({ id: editingStaff.id, payload });
    } else {
      createMutation.mutate({
        fullName,
        fullNameNormalized,
        email,
        phone,
        gender: gender || 'UNKNOWN',
        dateOfBirth,
        address,
        positionId: positionId || null,
        branchId: formBranchId,
      });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa nhân sự "${name}"?`, {
      title: 'Xóa nhân sự',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  // Handlers - Contract Modal
  const handleOpenCreateContract = () => {
    setEditingContract(null);
    setContractType('FULL_TIME');
    setEffectiveFrom('');
    setEffectiveTo('');
    setMinHoursPerWeek(30);
    setMaxHoursPerWeek(48);
    setIsContractModalOpen(true);
  };

  const handleOpenEditContract = (contract: any) => {
    setEditingContract(contract);
    setContractType(contract.contractType || 'FULL_TIME');
    setEffectiveFrom(contract.effectiveFrom || '');
    setEffectiveTo(contract.effectiveTo || '');
    setMinHoursPerWeek(contract.minHoursPerWeek || 30);
    setMaxHoursPerWeek(contract.maxHoursPerWeek || 48);
    setIsContractModalOpen(true);
  };

  const handleContractSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveFrom) {
      toast.error('Vui lòng chọn ngày hiệu lực hợp đồng');
      return;
    }

    const payload = {
      staffId: editingStaff.id,
      contractType,
      effectiveFrom,
      effectiveTo: effectiveTo || null,
      minHoursPerWeek: Number(minHoursPerWeek),
      maxHoursPerWeek: Number(maxHoursPerWeek),
      status: 'A',
    };

    if (editingContract) {
      updateContractMutation.mutate({ id: editingContract.id, payload });
    } else {
      createContractMutation.mutate(payload);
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
          Quản lý Nhân viên (Staffs)
        </h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Thêm nhân sự mới</span>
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
            <label htmlFor="filterStaffBranch">Chi nhánh</label>
            <select
              id="filterStaffBranch"
              className="form-control"
              value={inputBranchId}
              onChange={(e) => setInputBranchId(e.target.value)}
            >
              <option value="">Tất cả chi nhánh</option>
              {branches.map((b: any) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterStaffCode">Mã nhân viên</label>
            <input
              id="filterStaffCode"
              type="text"
              className="form-control"
              placeholder="Mã nhân viên..."
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterStaffName">Họ và tên</label>
            <input
              id="filterStaffName"
              type="text"
              className="form-control"
              placeholder="Tìm theo họ tên..."
              value={inputFullName}
              onChange={(e) => setInputFullName(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterStaffEmail">Email</label>
            <input
              id="filterStaffEmail"
              type="email"
              className="form-control"
              placeholder="Tìm theo email..."
              value={inputEmail}
              onChange={(e) => setInputEmail(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterStaffPhone">Số điện thoại</label>
            <input
              id="filterStaffPhone"
              type="text"
              className="form-control"
              placeholder="Tìm theo số điện thoại..."
              value={inputPhone}
              onChange={(e) => setInputPhone(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterStaffPosition">Chức vụ</label>
            <select
              id="filterStaffPosition"
              className="form-control"
              value={inputPositionId}
              onChange={(e) => setInputPositionId(e.target.value)}
            >
              <option value="">Tất cả chức vụ</option>
              {positions.map((pos: any) => (
                <option key={pos.id} value={pos.id}>
                  {pos.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterStaffStatus">Trạng thái</label>
            <select
              id="filterStaffStatus"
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
              <Search size={18} /> Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* Staff table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Họ tên</th>
                <th>Mã NV</th>
                <th>Chi nhánh</th>
                <th>Chức danh</th>
                <th>Email</th>
                <th>Số điện thoại</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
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
                    Đang tải danh sách nhân sự...
                  </td>
                </tr>
              ) : staffs.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không tìm thấy nhân sự nào thuộc chi nhánh.
                  </td>
                </tr>
              ) : (
                staffs.map((staff, index) => {
                  const isActive = staff.status === 'A';
                  return (
                    <tr key={staff.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <strong className="d-flex text-nowrap align-items-center gap-1">
                          {/* <User size={20} className="text-primary" /> */}
                          {staff.fullName}
                        </strong>
                      </td>
                      <td>
                        <code>{staff.code || `ID_${staff.id}`}</code>
                      </td>
                      <td>
                        <span className="badge bg-success">{staff.branchName}</span>
                      </td>
                      <td>
                        {staff.positionName ? (
                          <span className="badge badge-primary">{staff.positionName}</span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>{staff.email}</td>
                      <td>{staff.phone || '-'}</td>
                      <td>
                        <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
                          {isActive ? 'Hoạt động' : 'Đã nghỉ'}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-outline">
                          {formatDateTimeVi(staff.createdAt || '')}
                        </span>
                      </td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenEdit(staff)}
                            className="btn btn-outline btn-sm"
                            title="Sửa thông tin & hợp đồng"
                          >
                            <Edit2 size={12} /> Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(staff.id, staff.fullName)}
                            className="btn btn-danger btn-sm"
                            title="Xóa nhân sự"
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
        {pageData?.totalElements > 0 && (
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

      {/* Main configuration Modal */}
      {isModalOpen && (
        <div className="modal-overlay show" onClick={handleCloseModal}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {editingStaff ? `Chỉnh sửa nhân sự: ${fullName}` : 'Thêm nhân viên chi nhánh'}
              </h2>
              <button className="close-modal" onClick={handleCloseModal}>
                &times;
              </button>
            </div>

            {/* Modal Tabs Header */}
            {editingStaff && (
              <div className="modal-tabs">
                <div
                  className={`modal-tab${activeModalTab === 'general' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('general')}
                >
                  Thông tin cá nhân
                </div>
                <div
                  className={`modal-tab${activeModalTab === 'contracts' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('contracts')}
                >
                  Hợp đồng lao động ({contracts.length})
                </div>
                <div
                  className={`modal-tab${activeModalTab === 'account' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('account')}
                >
                  Tài khoản hệ thống
                </div>
              </div>
            )}

            {activeModalTab === 'general' && (
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label>Họ và tên nhân viên</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ví dụ: Nguyễn Văn A..."
                    />
                  </div>
                  <div className="form-group">
                    <label>Tên chuẩn hóa (Viết hoa, Không dấu)</label>
                    <input
                      type="text"
                      id="staffFullNameNormalized"
                      required
                      className="form-control"
                      placeholder="Ví dụ: NGUYEN VAN A"
                      value={fullNameNormalized}
                      onChange={(e) => setFullNameNormalized(e.target.value)}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Địa chỉ Email</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="email@example.com..."
                      />
                    </div>
                    <div className="form-group">
                      <label>Số điện thoại</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Ví dụ: 0988xxxxxx..."
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Giới tính</label>
                      <select
                        className="form-control"
                        value={gender || ''}
                        onChange={(e) => setGender(e.target.value as any)}
                      >
                        <option value="">-- Chọn giới tính --</option>
                        <option value="M">Nam (Male)</option>
                        <option value="F">Nữ (Female)</option>
                        <option value="O">Khác (Other)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Ngày sinh</label>
                      <input
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Địa chỉ liên hệ</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Số nhà, đường, quận/huyện..."
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Chi nhánh trực thuộc</label>
                      <select
                        className="form-control"
                        required
                        value={formBranchId}
                        onChange={(e) => setFormBranchId(e.target.value)}
                      >
                        <option value="">-- Chọn chi nhánh --</option>
                        {branches.map((b: any) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Chức danh (Vị trí làm việc)</label>
                      <select
                        className="form-control"
                        value={positionId}
                        onChange={(e) => setPositionId(e.target.value)}
                      >
                        <option value="">-- Chọn chức vụ --</option>
                        {positions.map((pos: any) => (
                          <option key={pos.id} value={pos.id}>
                            {pos.name} ({pos.code})
                          </option>
                        ))}
                      </select>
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
                  </div>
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
            )}

            {activeModalTab === 'contracts' && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-semibold">Lịch sử Hợp đồng lao động</span>
                  <button
                    type="button"
                    onClick={handleOpenCreateContract}
                    className="btn btn-primary btn-sm"
                  >
                    + Ký hợp đồng mới
                  </button>
                </div>

                <div className="table-container" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Loại HĐ</th>
                        <th>Ngày hiệu lực</th>
                        <th>Ngày hết hạn</th>
                        <th>Giờ tối thiểu / tuần</th>
                        <th>Giờ tối đa / tuần</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contracts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center text-muted py-3">
                            Chưa ký hợp đồng lao động nào.
                          </td>
                        </tr>
                      ) : (
                        contracts.map((c: any) => (
                          <tr key={c.id}>
                            <td>
                              <span className="badge bg-secondary">
                                {c.contractType === 'FULL_TIME'
                                  ? 'Toàn thời gian (Full-time)'
                                  : 'Bán thời gian (Part-time)'}
                              </span>
                            </td>
                            <td>{c.effectiveFrom}</td>
                            <td>
                              {c.effectiveTo || <span className="text-muted">Vô thời hạn</span>}
                            </td>
                            <td>{c.minHoursPerWeek} giờ</td>
                            <td>{c.maxHoursPerWeek} giờ</td>
                            <td>
                              <div
                                className="cell-actions"
                                style={{ display: 'flex', gap: '0.25rem' }}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditContract(c)}
                                  className="btn btn-outline btn-sm"
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const confirm = await showConfirm(
                                      'Bạn có chắc chắn muốn hủy bỏ hợp đồng này?',
                                      {
                                        title: 'Hủy hợp đồng',
                                        confirmText: 'Hủy hợp đồng',
                                        cancelText: 'Quay lại',
                                        type: 'danger',
                                      }
                                    );
                                    if (confirm) {
                                      deleteContractMutation.mutate(c.id);
                                    }
                                  }}
                                  className="btn btn-danger btn-sm"
                                  disabled={deleteContractMutation.isPending}
                                >
                                  Hủy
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

      {/* Contract Submodal */}
      {isContractModalOpen && (
        <div
          className="modal-overlay show"
          style={{ zIndex: 9000 }}
          onClick={() => setIsContractModalOpen(false)}
        >
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingContract ? 'Điều chỉnh hợp đồng' : 'Ký hợp đồng lao động mới'}</h2>
              <button className="close-modal" onClick={() => setIsContractModalOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleContractSubmit}>
              <div className="form-group">
                <label>Loại hình hợp đồng</label>
                <select
                  className="form-control"
                  value={contractType}
                  onChange={(e) => setContractType(e.target.value)}
                >
                  <option value="FULL_TIME">Toàn thời gian (FULL_TIME)</option>
                  <option value="PART_TIME">Bán thời gian (PART_TIME)</option>
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Ngày hiệu lực</label>
                  <input
                    type="date"
                    required
                    value={effectiveFrom}
                    onChange={(e) => setEffectiveFrom(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Ngày hết hạn (Có thể bỏ trống)</label>
                  <input
                    type="date"
                    value={effectiveTo}
                    onChange={(e) => setEffectiveTo(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Số giờ làm tối thiểu / tuần</label>
                  <input
                    type="number"
                    required
                    value={minHoursPerWeek}
                    onChange={(e) => setMinHoursPerWeek(Number(e.target.value))}
                  />
                </div>
                <div className="form-group">
                  <label>Số giờ làm tối đa / tuần</label>
                  <input
                    type="number"
                    required
                    value={maxHoursPerWeek}
                    onChange={(e) => setMaxHoursPerWeek(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  disabled={createContractMutation.isPending || updateContractMutation.isPending}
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

export default StaffManagementPage;
