import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import { formatDate, formatDateTime } from '@/utils/dateHelper';
import type { StaffResponse } from '@/types/staff.types';
import { useTranslation } from 'react-i18next';
import { useStaffStore } from '@/store/useStaffStore';
import Modal from '@/components/common/Modal';
import AdminLayout from '@/layouts/AdminLayout';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';
import CommonDatePicker from '@/components/common/CommonDatePicker';

export const StaffManagementPage = () => {
  const { t } = useTranslation();
  const branchId = useStaffStore().branchId;

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([{ colId: 'createdAt', direction: 'desc' }]);

  // Actual search query states
  const [filterCode, setFilterCode] = useState('');
  const [filterFullName, setFilterFullName] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterPhone, setFilterPhone] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPositionId, setFilterPositionId] = useState('');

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
      branchId,
      page,
      size,
      sorts,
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
          branchId: branchId,
          code: filterCode || undefined,
          fullName: filterFullName || undefined,
          email: filterEmail || undefined,
          phone: filterPhone || undefined,
          status: filterStatus || undefined,
          positionId: filterPositionId || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
    enabled: !!branchId,
  });
  const staffs = staffsRes?.data?.data?.content || [];
  const pageData = staffsRes?.data?.data || { totalElements: 0, totalPages: 0 };

  // Fetch contracts of editing staff
  const { data: contractsRes } = useQuery({
    queryKey: ['staffContracts', editingStaff?.id],
    queryFn: () => api.common.getStaffContracts(editingStaff.id, { page: 0, size: 100 }),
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
    <AdminLayout
      title={t('manager.staffs.title')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'code',
              label: t('manager.staffs.code'),
              placeholder: t('manager.staffs.placeholderCode'),
            },
            {
              name: 'fullName',
              label: t('manager.staffs.name'),
              placeholder: t('manager.staffs.placeholderName'),
            },
            {
              name: 'email',
              label: t('manager.staffs.email'),
              placeholder: t('manager.staffs.placeholderEmail'),
            },
            {
              name: 'phone',
              label: t('manager.staffs.phone'),
              placeholder: t('manager.staffs.placeholderPhone'),
            },
            {
              name: 'positionId',
              label: t('manager.staffs.position'),
              type: 'select',
              options: [
                { label: t('manager.staffs.allPositions'), value: '' },
                ...positions.map((pos: any) => ({
                  label: pos.name,
                  value: pos.id,
                })),
              ],
            },
            {
              name: 'status',
              label: t('common.table.status'),
              type: 'select',
              options: [
                { label: t('manager.staffs.allStatuses'), value: '' },
                { label: t('manager.staffs.active'), value: 'A' },
                { label: t('manager.staffs.inactive'), value: 'D' },
              ],
            },
          ]}
          initialValues={{
            code: filterCode,
            fullName: filterFullName,
            email: filterEmail,
            phone: filterPhone,
            positionId: filterPositionId,
            status: filterStatus,
          }}
          onSearch={(filters) => {
            setFilterCode(filters.code || '');
            setFilterFullName(filters.fullName || '');
            setFilterEmail(filters.email || '');
            setFilterPhone(filters.phone || '');
            setFilterPositionId(filters.positionId || '');
            setFilterStatus(filters.status || '');
            setPage(0);
          }}
          showReset
          onReset={() => {
            setFilterCode('');
            setFilterFullName('');
            setFilterEmail('');
            setFilterPhone('');
            setFilterPositionId('');
            setFilterStatus('');
            setPage(0);
          }}
        />
      }
    >
      <DataGrid
        rows={staffs}
        loading={isLoading}
        showIndexColumn
        showActionColumn
        actionColumnHeader={t('common.table.actions')}
        // freezeActionColumn
        emptyDataText={t('manager.staffs.empty')}
        loadingText={t('manager.staffs.loading')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('manager.staffs.code'),
            sortable: true,
            render: (staff: StaffResponse) => (
              <code>
                <strong>{staff.code}</strong>
              </code>
            ),
          },
          {
            id: 'fullName',
            header: t('manager.staffs.name'),
            sortable: true,
            render: (staff: StaffResponse) => (
              <strong className="d-flex text-nowrap align-items-center gap-1">
                {staff.fullName}
              </strong>
            ),
          },
          {
            id: 'positionName',
            header: t('manager.staffs.position'),
            render: (staff: StaffResponse) => (
              <span className="text-nowrap">{staff.positionName || '-'}</span>
            ),
          },
          {
            id: 'email',
            header: t('manager.staffs.email'),
            sortable: true,
            render: (staff: StaffResponse) => staff.email || '-',
          },
          {
            id: 'phone',
            header: t('manager.staffs.phone'),
            render: (staff: StaffResponse) => staff.phone || '-',
          },
          {
            id: 'status',
            header: t('common.table.status'),
            sortable: true,
            render: (staff: StaffResponse) => {
              const isActive = staff.status === 'A';
              return (
                <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
                  {isActive ? t('manager.staffs.active') : t('manager.staffs.inactive')}
                </span>
              );
            },
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (staff: StaffResponse) => (
              <span className="badge badge-outline">{formatDateTime(staff.createdAt || '')}</span>
            ),
          },
        ]}
        actionColumnRender={(staff: StaffResponse) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(staff);
              }}
              className="btn btn-outline btn-sm"
              title={t('common.action.view')}
            >
              {t('common.action.view')}
            </button>
          </div>
        )}
        pagination={{
          page,
          size,
          totalPages: pageData.totalPages,
          totalElements: pageData.totalElements,
          setPage,
          setSize,
          show: pageData.totalElements > 0,
        }}
      />

      {/* Main configuration Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={t('manager.staffs.detailTitle', { name: fullName })}
        size="xl"
        readOnly={true}
        closeOnOverlayClick={true}
        multipleTabs={!!editingStaff}
        generalTabName={t('manager.staffs.personalInfo')}
        activeTab={activeModalTab}
        onTabChange={(tabId) => setActiveModalTab(tabId as any)}
        tabItems={
          editingStaff
            ? [
                {
                  id: 'contracts',
                  name: `${t('manager.staffs.contractInfo')} (${contracts.length})`,
                  show: true,
                  component: (
                    <div>
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <span className="fw-semibold">{t('manager.staffs.contractList')}</span>
                      </div>

                      <div
                        className="table-container"
                        style={{ maxHeight: '300px', overflowY: 'auto' }}
                      >
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>{t('manager.staffs.contractType')}</th>
                              <th>{t('manager.staffs.contractStart')}</th>
                              <th>{t('manager.staffs.contractEnd')}</th>
                              <th>{t('manager.staffs.minHours')}</th>
                              <th>{t('manager.staffs.maxHours')}</th>
                              <th>{t('common.table.actions')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {contracts.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="text-center text-muted py-3">
                                  {t('manager.staffs.noContract')}
                                </td>
                              </tr>
                            ) : (
                              contracts.map((c: any) => (
                                <tr key={c.id}>
                                  <td>
                                    <span
                                      className={`badge ${c.contractType === 'FULL_TIME' ? 'badge-primary' : 'badge-secondary'}`}
                                    >
                                      {c.contractType === 'FULL_TIME'
                                        ? t('manager.staffs.contractFull')
                                        : t('manager.staffs.contractPart')}
                                    </span>
                                  </td>
                                  <td>{formatDate(c.effectiveFrom)}</td>
                                  <td>
                                    {formatDate(c.effectiveTo) || (
                                      <span className="text-muted">
                                        {t('manager.staffs.indefinite')}
                                      </span>
                                    )}
                                  </td>
                                  <td>{t('manager.staffs.hours', { count: c.minHoursPerWeek })}</td>
                                  <td>{t('manager.staffs.hours', { count: c.maxHoursPerWeek })}</td>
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
                                        {t('common.action.view')}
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
                  ),
                },
              ]
            : []
        }
      >
        <fieldset
          disabled
          className="d-flex flex-column gap-3"
          style={{ border: 'none', padding: 0, margin: 0 }}
        >
          <div className="form-item">
            <label>{t('manager.staffs.code')}</label>
            <input
              type="text"
              required
              value={editingStaff?.code || ''}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: ANV123"
            />
          </div>
          <div className="form-item">
            <label>{t('manager.staffs.name')}</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Văn A..."
            />
          </div>
          <div className="form-item">
            <label>{t('manager.staffs.nameNomalized')}</label>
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
            <div className="form-item">
              <label>{t('manager.staffs.email')}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com..."
              />
            </div>
            <div className="form-item">
              <label>{t('manager.staffs.phone')}</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ví dụ: 0988xxxxxx..."
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-item">
              <label>{t('manager.staffs.gender')}</label>
              <select
                className="form-control"
                value={gender || ''}
                onChange={(e) => setGender(e.target.value as any)}
              >
                <option value="">{t('manager.staffs.gender')}</option>
                <option value="M">{t('manager.staffs.genderM')}</option>
                <option value="F">{t('manager.staffs.genderF')}</option>
                <option value="O">{t('manager.staffs.genderO')}</option>
              </select>
            </div>
            <div className="form-item">
              <label>{t('manager.staffs.dob')}</label>
              <CommonDatePicker
                value={formatDate(dateOfBirth)}
                onChange={(value) => setDateOfBirth(value)}
              />
            </div>
          </div>

          <div className="form-item">
            <label>{t('manager.staffs.address')}</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Số nhà, đường, quận/huyện..."
            />
          </div>

          <div className="form-row">
            <div className="form-item">
              <label>{t('manager.staffs.position')}</label>
              <select
                className="form-control"
                value={positionId}
                onChange={(e) => setPositionId(e.target.value)}
              >
                <option value="">{t('manager.staffs.position')}</option>
                {positions.map((pos: any) => (
                  <option key={pos.id} value={pos.id}>
                    {pos.name} ({pos.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-item">
              <label>{t('manager.staffs.status')}</label>
              <select
                className="form-control"
                value={status || ''}
                onChange={(e) => setStatus(e.target.value as any)}
              >
                <option value="">{t('manager.staffs.status')}</option>
                <option value="A">{t('manager.staffs.active')}</option>
                <option value="D">{t('manager.staffs.inactive')}</option>
              </select>
            </div>
          </div>
        </fieldset>
      </Modal>

      {/* Contract Submodal */}
      <Modal
        isOpen={isContractModalOpen}
        onClose={() => setIsContractModalOpen(false)}
        title={t('manager.staffs.contractTitle')}
        size="md"
        readOnly={true}
        closeOnOverlayClick={true}
        overlayStyle={{ zIndex: 9000 }}
      >
        <fieldset
          disabled
          className="d-flex flex-column gap-3"
          style={{ border: 'none', padding: 0, margin: 0 }}
        >
          <div className="form-item">
            <label>{t('manager.staffs.contractType')}</label>
            <select
              className="form-control"
              value={contractType}
              onChange={(e) => setContractType(e.target.value)}
            >
              <option value="FULL_TIME">{t('manager.staffs.contractFull')}</option>
              <option value="PART_TIME">{t('manager.staffs.contractPart')}</option>
            </select>
          </div>

          <div className="form-row">
            <div className="form-item">
              <label>{t('manager.staffs.contractStart')}</label>
              <input
                type="date"
                required
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
              />
            </div>
            <div className="form-item">
              <label>{t('manager.staffs.contractEnd')}</label>
              <input
                type="date"
                value={effectiveTo}
                onChange={(e) => setEffectiveTo(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-item">
              <label>{t('manager.staffs.minHours')}</label>
              <input
                type="number"
                required
                value={minHoursPerWeek}
                onChange={(e) => setMinHoursPerWeek(Number(e.target.value))}
              />
            </div>
            <div className="form-item">
              <label>{t('manager.staffs.maxHours')}</label>
              <input
                type="number"
                required
                value={maxHoursPerWeek}
                onChange={(e) => setMaxHoursPerWeek(Number(e.target.value))}
              />
            </div>
          </div>
        </fieldset>
      </Modal>
    </AdminLayout>
  );
};

export default StaffManagementPage;
