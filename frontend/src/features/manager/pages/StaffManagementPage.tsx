import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import Pagination from '@/components/common/Pagination';
import { formatDateTimeVi } from '@/utils/dateHelper';
import type { StaffResponse } from '@/types/staff.types';

export const StaffManagementPage = () => {
  const { activeBranchId } = useAuthStore();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states
  const [inputCode, setInputCode] = useState('');
  const [inputFullName, setInputFullName] = useState('');
  const [inputEmail, setInputEmail] = useState('');
  const [inputPhone, setInputPhone] = useState('');
  const [inputStatus, setInputStatus] = useState('');
  const [inputPositionId, setInputPositionId] = useState('');

  // Actual search query states
  const [filterCode, setFilterCode] = useState('');
  const [filterFullName, setFilterFullName] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterPhone, setFilterPhone] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPositionId, setFilterPositionId] = useState('');

  const handleSearch = () => {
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
  const [activeModalTab, setActiveModalTab] = useState<'general' | 'contracts'>('general');

  // Sub-resource Modal states (for creating/editing contracts)
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);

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

  // Form states - Contract
  const [contractType, setContractType] = useState('FULL_TIME');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [minHoursPerWeek, setMinHoursPerWeek] = useState<number>(30);
  const [maxHoursPerWeek, setMaxHoursPerWeek] = useState<number>(48);

  // Fetch Positions for dropdown
  const { data: positionsRes } = useQuery({
    queryKey: ['positionsAllForStaff'],
    queryFn: () => api.common.getAllPositions(100),
  });
  const positions = positionsRes?.data?.data?.content || [];

  // Fetch staff list for active branch
  const { data: staffsRes, isLoading } = useQuery({
    queryKey: [
      'branchStaffsList',
      activeBranchId,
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
          branchId: activeBranchId,
          code: filterCode || undefined,
          fullName: filterFullName || undefined,
          email: filterEmail || undefined,
          phone: filterPhone || undefined,
          status: filterStatus || undefined,
          positionId: filterPositionId || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
    enabled: !!activeBranchId,
  });
  const staffs = staffsRes?.data?.data?.content || [];
  const pageData = staffsRes?.data?.data || { totalElements: 0, totalPages: 0 };

  // Fetch contracts of editing staff
  const { data: contractsRes } = useQuery({
    queryKey: ['staffContracts', editingStaff?.id],
    queryFn: () => api.common.getStaffContracts(editingStaff.id),
    enabled: !!editingStaff?.id && activeModalTab === 'contracts',
  });
  const contracts = contractsRes?.data?.data?.content || [];

  // Handlers - Staff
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
    setActiveModalTab('general');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  // Handlers - Contract Modal
  const handleOpenEditContract = (contract: any) => {
    setContractType(contract.contractType || 'FULL_TIME');
    setEffectiveFrom(contract.effectiveFrom || '');
    setEffectiveTo(contract.effectiveTo || '');
    setMinHoursPerWeek(contract.minHoursPerWeek || 30);
    setMaxHoursPerWeek(contract.maxHoursPerWeek || 48);
    setIsContractModalOpen(true);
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
              Tìm kiếm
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
                  const positionName = staff.positionName || '-';
                  return (
                    <tr key={staff.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <strong className="d-flex align-items-center gap-1">
                          {staff.fullName}
                        </strong>
                      </td>
                      <td>
                        <code>{staff.code || `ID_${staff.id}`}</code>
                      </td>
                      <td>{positionName}</td>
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
                            title="Chi tiết thông tin & hợp đồng"
                          >
                            Chi tiết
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
              <h2>Chi tiết nhân sự: {fullName}</h2>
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
              </div>
            )}

            {activeModalTab === 'general' && (
              <form onSubmit={(e) => e.preventDefault()}>
                <div className="modal-body">
                  <fieldset disabled style={{ border: 'none', padding: 0, margin: 0 }}>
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
                  </fieldset>
                </div>
                <div className="modal-footer mt-4 pt-3 border-top">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="btn btn-outline w-100"
                  >
                    Đóng
                  </button>
                </div>
              </form>
            )}

            {activeModalTab === 'contracts' && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-semibold">Lịch sử Hợp đồng lao động</span>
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
                                  Chi tiết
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
              <h2>Chi tiết hợp đồng lao động</h2>
              <button className="close-modal" onClick={() => setIsContractModalOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={(e) => e.preventDefault()}>
              <fieldset disabled style={{ border: 'none', padding: 0, margin: 0 }}>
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
              </fieldset>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="button"
                  onClick={() => setIsContractModalOpen(false)}
                  className="btn btn-outline w-100"
                >
                  Đóng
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
