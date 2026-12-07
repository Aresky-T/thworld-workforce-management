import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Edit2, Trash2 } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import AdminLayout from '@/layouts/AdminLayout';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import { formatDateTimeVi } from '@/utils/dateHelper';
import type { StaffResponse } from '@/types/staff.types';
import StaffDetailsModal from '../components/staff/StaffDetailsModal';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const StaffManagementPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'modifiedAt', direction: 'desc' },
    { colId: 'createdAt', direction: 'desc' },
  ]);

  // Actual search query states
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterCode, setFilterCode] = useState('');
  const [filterFullName, setFilterFullName] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterPhone, setFilterPhone] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPositionId, setFilterPositionId] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);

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
      page,
      size,
      sorts,
      filterBranchId,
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
        { page, size, sort: buildSortParam(sorts) }
      ),
  });
  const staffs = staffsRes?.data?.data?.content || [];
  const pageData = staffsRes?.data?.data || { totalElements: 0, totalPages: 0 };

  const deleteMutation = useMutation({
    mutationFn: (staffId: string) => api.common.deleteStaff(staffId),
    onSuccess: () => {
      toast.success(t('admin.staff.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['adminStaffsList'] });
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.staff.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  // Handlers - Staff
  const handleOpenCreate = () => {
    setEditingStaff(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (staff: StaffResponse) => {
    setEditingStaff(staff);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setEditingStaff(null);
    setIsModalOpen(false);
  };

  const handleDelete = async (id: string, name: string) => {
    const confirm = await showConfirm(t('admin.staff.deleteConfirm', { name }), {
      title: t('admin.staff.deleteTitle'),
      confirmText: t('admin.user.deleteConfirmBtn'),
      cancelText: t('common.action.cancel'),
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <AdminLayout
      title={t('admin.staff.title')}
      onAdd={handleOpenCreate}
      addLabel={t('admin.staff.addNew')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'branchId',
              label: t('admin.staff.branch'),
              type: 'select',
              options: [
                { label: t('admin.staff.allBranches'), value: '' },
                ...branches.map((b: any) => ({
                  label: `${b.name} (${b.code})`,
                  value: b.id,
                })),
              ],
            },
            {
              name: 'code',
              label: t('admin.staff.code'),
              placeholder: t('admin.staff.codePlaceholder'),
            },
            {
              name: 'fullName',
              label: t('admin.staff.fullName'),
              placeholder: t('admin.staff.fullNamePlaceholder'),
            },
            {
              name: 'email',
              label: t('common.table.email'),
              placeholder: t('admin.staff.emailPlaceholder'),
            },
            {
              name: 'phone',
              label: t('admin.staff.phone'),
              placeholder: t('admin.staff.phonePlaceholder'),
            },
            {
              name: 'positionId',
              label: t('admin.staff.position'),
              type: 'select',
              options: [
                { label: t('admin.staff.allPositions'), value: '' },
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
                { label: t('admin.staff.allStatus'), value: '' },
                { label: t('common.status.active'), value: 'A' },
                { label: t('common.status.inactive'), value: 'D' },
              ],
            },
          ]}
          initialValues={{
            branchId: filterBranchId,
            code: filterCode,
            fullName: filterFullName,
            email: filterEmail,
            phone: filterPhone,
            positionId: filterPositionId,
            status: filterStatus,
          }}
          onSearch={(filters) => {
            setFilterBranchId(filters.branchId || '');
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
            setFilterBranchId('');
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
      modal={
        <StaffDetailsModal
          open={isModalOpen}
          staff={editingStaff}
          onClose={handleCloseModal}
          onSubmitSuccess={() => {}}
        />
      }
    >
      <DataGrid
        showTitle
        title={t('admin.staff.listTitle', 'Danh sách nhân viên')}
        rows={staffs}
        showIndexColumn
        showActionColumn
        loading={isLoading}
        emptyDataText={t('admin.staff.noStaffFound')}
        loadingText={t('admin.staff.loadingStaff')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('admin.staff.codeTable'),
            sortable: true,
            render: (staff) => (
              <code>
                <strong>{staff.code || `ID_${staff.id}`}</strong>
              </code>
            ),
          },
          {
            id: 'fullName',
            header: t('admin.staff.fullNameTable'),
            sortable: true,
            render: (staff) => (
              <strong className="d-flex text-nowrap align-items-center gap-1">
                {staff.fullName}
              </strong>
            ),
          },
          {
            id: 'branchName',
            header: t('admin.staff.branch'),
            sortable: true,
            render: (staff) => <span className="badge badge-success">{staff.branchName}</span>,
          },
          {
            id: 'positionName',
            header: t('admin.staff.positionTable'),
            sortable: true,
            render: (staff) =>
              staff.positionName ? (
                <span className="badge badge-primary">{staff.positionName}</span>
              ) : (
                '-'
              ),
          },
          {
            id: 'email',
            header: t('common.table.email'),
            sortable: true,
            render: (staff) => staff.email,
          },
          {
            id: 'phone',
            header: t('admin.staff.phone'),
            sortable: true,
            render: (staff) => staff.phone || '-',
          },
          {
            id: 'status',
            header: t('common.table.status'),
            render: (staff) => {
              const isActive = staff.status === 'A';
              return (
                <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
                  {isActive ? t('common.status.active') : t('common.status.inactive')}
                </span>
              );
            },
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (staff) => (
              <span className="badge badge-outline">{formatDateTimeVi(staff.createdAt || '')}</span>
            ),
          },
          {
            id: 'createdBy',
            header: t('common.table.createdBy'),
            render: (staff) => staff.createdBy || '-',
          },
          {
            id: 'modifiedAt',
            header: t('common.table.modifiedAt'),
            sortable: true,
            render: (staff) =>
              staff.modifiedAt && staff.modifiedAt !== staff.createdAt ? (
                <span className="badge badge-outline">{formatDateTimeVi(staff.modifiedAt)}</span>
              ) : (
                '-'
              ),
          },
          {
            id: 'modifiedBy',
            header: t('common.table.modifiedBy'),
            render: (staff) => (staff.modifiedAt !== staff.createdAt ? staff.modifiedBy : '-'),
          },
        ]}
        actionColumnRender={(staff) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(staff);
              }}
              className="btn btn-outline btn-sm"
              title={t('common.action.edit')}
            >
              <Edit2 size={12} /> {t('common.action.edit')}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(staff.id, staff.fullName);
              }}
              className="btn btn-danger btn-sm"
              title={t('common.action.delete')}
            >
              <Trash2 size={12} /> {t('common.action.delete')}
            </button>
          </div>
        )}
        pagination={{
          page,
          size,
          setPage,
          setSize,
          totalPages: pageData.totalPages,
          totalElements: pageData.totalElements,
          show: pageData.totalElements > 0,
        }}
      />
    </AdminLayout>
  );
};

export default StaffManagementPage;
