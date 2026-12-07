import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Edit2, Trash2 } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import type { GroupCreateForm, GroupResponse } from '@/types/auth.types';
import GroupFilter from '@/features/admin/components/group/GroupFilter';
import GroupDetailsModal from '@/features/admin/components/group/GroupDetailsModal';
import DataGrid from '@/components/common/DataGrid';
import { formatDateTimeVi } from '@/utils/dateHelper';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';
import AdminLayout from '@/layouts/AdminLayout';
import { useAuthStore } from '@/store/useAuthStore';

export const GroupManagementPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const activeRole = useAuthStore().activeRole;

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'modifiedAt', direction: 'desc' },
    { colId: 'createdAt', direction: 'desc' }
  ]);

  // Actual search query states
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupResponse | null>(null);

  // Fetch groups list
  const { data: groupsRes, isLoading } = useQuery({
    queryKey: ['groupsList', page, size, sorts, filterCode, filterName, filterStatus],
    queryFn: () =>
      api.auth.getAllGroups(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
  });
  const groupsResData = groupsRes?.data?.data;
  const groups = groupsResData?.content || [];
  const pageData = {
    totalPages: groupsResData?.totalPages || 1,
    totalElements: groupsResData?.totalElements || 0,
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: GroupCreateForm) => api.auth.createGroup(payload),
    onSuccess: () => {
      toast.success(t('admin.group.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['groupsList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.error?.message ||
        err.message ||
        t('admin.group.createError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.auth.updateGroup(id, payload),
    onSuccess: () => {
      toast.success(t('admin.group.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['groupsList'] });
      queryClient.invalidateQueries({ queryKey: ['groupDetails'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.group.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.auth.deleteGroup(id),
    onSuccess: () => {
      toast.success(t('admin.group.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['groupsList'] });
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.group.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingGroup(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (group: any) => {
    const isProtected = group.code === 'SUPER_ADMIN' && activeRole !== 'SUPER_ADMIN';
    if (isProtected) {
      toast.error('Bạn đã bị giới hạn quyền chỉnh sửa!');
      return;
    }
    setEditingGroup(group);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingGroup(null);
  };

  const handleDelete = async (id: string, gcode: string) => {
    const confirm = await showConfirm(t('admin.group.deleteConfirm', { code: gcode }), {
      title: t('admin.group.deleteTitle'),
      confirmText: t('admin.user.deleteConfirmBtn'),
      cancelText: t('common.action.cancel'),
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  const renderGroupDetailsModal = () => {
    return (
      <GroupDetailsModal
        open={isModalOpen}
        group={editingGroup}
        saveButtonDisabled={createMutation.isPending || updateMutation.isPending}
        onClose={handleCloseModal}
        onSubmit={({
          code,
          name,
          description,
          status,
          userIds,
          apiPermissionTrees,
          viewFuncPermissionTrees,
          fullAccessApi,
          fullAccessView,
          enableStaffQueries,
        }) => {
          if (!code || !name) {
            toast.error(t('admin.group.validationError'));
            return;
          }

          const payload: any = {
            code,
            name,
            description,
            status,
            fullAccessApi,
            fullAccessView,
            enableStaffQueries,
          };

          if (editingGroup) {
            payload.userIds = userIds;

            payload.permissionTrees = apiPermissionTrees.map((api) => ({
              id: api.id,
              isMapped: api.mapped,
            }));

            payload.viewFuncPermissionTrees = viewFuncPermissionTrees.map((view) => ({
              id: view.id,
              isMapped: view.mapped,
            }));

            updateMutation.mutate({ id: editingGroup.id, payload });
          } else {
            createMutation.mutate(payload);
          }
        }}
      />
    );
  };

  return (
    <AdminLayout
      title={t('admin.group.title')}
      onAdd={handleOpenCreate}
      addLabel={t('admin.group.addNew')}
      filter={
        <GroupFilter
          onSubmit={(formData) => {
            setFilterCode(formData.code);
            setFilterName(formData.name);
            setFilterStatus(formData.status);
            setPage(0);
          }}
        />
      }
      modal={renderGroupDetailsModal()}
    >
      <DataGrid
        showTitle
        title={t('admin.group.listTitle', 'Danh sách nhóm NSD')}
        rows={groups}
        showIndexColumn
        showActionColumn
        loading={isLoading}
        emptyDataText={t('admin.group.noGroupsFound')}
        loadingText={t('admin.group.loadingGroups')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('admin.group.codeTable'),
            sortable: true,
            render: (group) => (
              <code>
                <strong>{group.code}</strong>
              </code>
            ),
          },
          {
            id: 'name',
            header: t('admin.group.nameTable'),
            sortable: true,
            render: (group) => <strong className="text-nowrap">{group.name}</strong>,
          },
          {
            id: 'status',
            header: t('common.table.status'),
            render: (group) => {
              const isActive = group.status === 'A';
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
            render: (group) => (
              <span className="badge badge-outline">{formatDateTimeVi(group.createdAt || '')}</span>
            ),
          },
          {
            id: 'createdBy',
            sortable: true,
            header: t('common.table.createdBy'),
            render: (group) => group.createdBy || '-',
          },
          {
            id: 'modifiedAt',
            header: t('common.table.modifiedAt'),
            sortable: true,
            render: (group) =>
              group.modifiedAt ? (
                <span className="badge badge-outline">{formatDateTimeVi(group.modifiedAt)}</span>
              ) : (
                '-'
              ),
          },
          {
            id: 'modifiedBy',
            header: t('common.table.modifiedBy'),
            sortable: true,
            render: (group) => group.modifiedBy || '-',
          },
        ]}
        actionColumnRender={(group) => {
          const isProtected = group.code === 'SUPER_ADMIN' && activeRole !== 'SUPER_ADMIN';
          return (
            !isProtected && (
              <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => handleOpenEdit(group)}
                  className="btn btn-outline btn-sm"
                  title={t('admin.group.editTooltip')}
                >
                  <Edit2 size={12} /> {t('common.action.edit')}
                </button>
                <button
                  onClick={() => group.id && handleDelete(group.id, group.code || '')}
                  className="btn btn-danger btn-sm"
                  title={t('admin.group.deleteTooltip')}
                >
                  <Trash2 size={12} /> {t('common.action.delete')}
                </button>
              </div>
            )
          );
        }}
        pagination={{
          page,
          setPage,
          size,
          setSize,
          totalPages: pageData.totalPages,
          totalElements: pageData.totalElements,
          show: pageData.totalElements > 0,
        }}
      />
    </AdminLayout>
  );
};

export default GroupManagementPage;
