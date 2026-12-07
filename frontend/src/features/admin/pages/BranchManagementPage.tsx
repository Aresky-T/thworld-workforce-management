import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Edit2, Trash2 } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import AdminLayout from '@/layouts/AdminLayout';
import DataGrid from '@/components/common/DataGrid';
import type { BranchCreateForm, BranchResponse } from '@/types/common.types';
import BranchDetailsModal from '../components/branch/BranchDetailsModal';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';
import BranchFilter from '../components/branch/BranchFilter';
import { formatDateTimeVi } from '@/utils/dateHelper';

export const BranchManagementPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [editingBranch, setEditingBranch] = useState<BranchResponse | null>(null);
  const [isOpenModal, setIsModalOpen] = useState<boolean>(false);

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'modifiedAt', direction: 'desc' },
    { colId: 'createdAt', direction: 'desc' },
  ]);
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Fetch branches list
  const { data: branchesRes, isLoading } = useQuery({
    queryKey: ['branchesList', page, size, sorts, filterCode, filterName, filterStatus],
    queryFn: () =>
      api.common.getAllBranchesWithFilter(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
  });
  const branchesResData = branchesRes?.data?.data;
  const branches = branchesResData?.content || [];
  const pageData = branchesResData || { totalPages: 1, totalElements: 0 };

  // Branch Mutations
  const createMutation = useMutation({
    mutationFn: (form: BranchCreateForm) => api.common.createBranch(form),
    onSuccess: () => {
      toast.success(t('admin.branch.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['branchesList'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.branch.createError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateBranch(id, payload),
    onSuccess: () => {
      toast.success(t('admin.branch.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['branchesList'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.branch.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (branchId: string) => api.common.deleteBranch(branchId),
    onSuccess: () => {
      toast.success(t('admin.branch.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['branchesList'] });
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.branch.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  // Handlers - Branch
  const handleOpenCreate = () => {
    setEditingBranch(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (branch: BranchResponse) => {
    setEditingBranch(branch);
    setIsModalOpen(true);
  };

  const handleDelete = async (branch: BranchResponse) => {
    const { id, code } = branch;
    const confirm = await showConfirm(t('admin.branch.deleteConfirm', { code }), {
      title: t('admin.branch.deleteTitle'),
      confirmText: t('admin.branch.deleteConfirmBtn'),
      cancelText: t('common.action.cancel'),
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <AdminLayout
      title={t('admin.branch.title')}
      onAdd={handleOpenCreate}
      addLabel={t('admin.branch.addNew')}
      filter={
        <BranchFilter
          onSubmit={(filters) => {
            setFilterCode(filters.code || '');
            setFilterName(filters.name || '');
            setFilterStatus(filters.status || '');
            setPage(0);
          }}
        />
      }
      modal={
        <BranchDetailsModal
          open={isOpenModal}
          branch={editingBranch}
          onClose={() => {
            setEditingBranch(null);
            setIsModalOpen(false);
          }}
          saveButtonDisabled={createMutation.isPending || updateMutation.isPending}
          onSubmit={({ code, name, level, locationId, status }) => {
            if (!code || !name) {
              toast.error(t('admin.branch.validationError'));
              return;
            }

            if (editingBranch) {
              updateMutation.mutate({
                id: editingBranch.id,
                payload: {
                  name,
                  level,
                  locationId: locationId || undefined,
                  status: status,
                },
              });
            } else {
              createMutation.mutate({
                code,
                name,
                level,
                locationId: locationId || undefined,
              });
            }
          }}
        />
      }
    >
      <DataGrid
        showTitle
        title={t('admin.branch.listTitle', 'Danh sách chi nhánh')}
        rows={branches}
        showIndexColumn
        showActionColumn
        loading={isLoading}
        emptyDataText={t('admin.branch.noBranchesFound')}
        loadingText={t('admin.branch.loadingBranches')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('admin.branch.codeTable'),
            sortable: true,
            render: (b) => (
              <code>
                <strong>{b.code}</strong>
              </code>
            ),
          },
          {
            id: 'name',
            header: t('admin.branch.nameTable'),
            sortable: true,
            render: (b) => <strong className="text-nowrap">{b.name}</strong>,
          },
          {
            id: 'level',
            header: t('admin.branch.levelTable'),
            sortable: true,
            render: (b) => (
              <span className="text-nowrap badge badge-primary">
                {b.level === 'HQT'
                  ? t('admin.branch.level.HQT')
                  : b.level === 'REG'
                    ? t('admin.branch.level.REG')
                    : b.level === 'BRA'
                      ? t('admin.branch.level.BRA')
                      : t('admin.branch.level.DEP')}
              </span>
            ),
          },
          {
            id: 'locationName',
            header: t('admin.branch.locationTable'),
            sortable: true,
            render: (b) => <span className="text-nowrap text-muted">{b.locationName || '-'}</span>,
          },
          {
            id: 'status',
            header: t('common.table.status'),
            render: (b) => {
              const isActive = b.status === 'A';
              return (
                <span className={`badge ${isActive ? 'badge-success' : 'badge-danger'}`}>
                  {isActive ? t('common.status.active') : t('common.status.inactive')}
                </span>
              );
            },
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (b) => (
              <span className="badge badge-outline">{formatDateTimeVi(b.createdAt || '')}</span>
            ),
          },
          {
            id: 'createdBy',
            header: t('common.table.createdBy'),
            render: (b) => b.createdBy || '-',
          },
          {
            id: 'modifiedAt',
            header: t('common.table.modifiedAt'),
            sortable: true,
            render: (b) =>
              b.modifiedAt && b.modifiedAt !== b.createdAt ? (
                <span className="badge badge-outline">{formatDateTimeVi(b.modifiedAt || '')}</span>
              ) : (
                '-'
              ),
          },
          {
            id: 'modifiedBy',
            header: t('common.table.modifiedBy'),
            render: (b) => (b.modifiedAt && b.modifiedAt !== b.createdAt ? b.modifiedBy : '-'),
          },
        ]}
        actionColumnRender={(b) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(b);
              }}
              className="btn btn-outline btn-sm"
              title={t('admin.branch.editTooltip') || ''}
            >
              <Edit2 size={12} /> {t('common.action.edit')}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(b);
              }}
              className="btn btn-danger btn-sm"
              title={t('admin.branch.deleteTooltip') || ''}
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

export default BranchManagementPage;
