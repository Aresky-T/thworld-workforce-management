import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Edit2, Trash2, Shield } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDateTimeVi } from '@/utils/dateHelper';
import AdminLayout from '@/layouts/AdminLayout';
import DataGrid from '@/components/common/DataGrid';
import UserFilter from '../components/user/UserFilter';
import UserDetailsModal from '../components/user/UserDetailsModal';
import apis from '@/apis';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const UserManagementPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { userInfo } = useAuthStore();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'createdAt', direction: 'desc' },
    { colId: 'username', direction: 'asc' },
    { colId: 'email', direction: 'asc' },
  ]);

  // Local input states
  const [inputUsername, setInputUsername] = useState('');
  const [inputEmail, setInputEmail] = useState('');

  // Actual search query states
  const [searchUsername, setSearchUsername] = useState('');
  const [searchEmail, setSearchEmail] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  // Fetch users list
  const { data: usersRes, isLoading } = useQuery({
    queryKey: ['usersList', page, size, sorts, searchUsername, searchEmail],
    queryFn: () =>
      apis.auth.getAllUsers(
        {
          username: searchUsername || undefined,
          email: searchEmail || undefined,
        },
        {
          page,
          size,
          sort: buildSortParam(sorts),
        }
      ),
  });
  const usersResData = usersRes?.data?.data;
  const users = usersResData?.content || [];
  const pageData = {
    totalPages: usersResData?.totalPages || 1,
    totalElements: usersResData?.totalElements || 0,
  };

  // Mutations
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apis.auth.deleteUser(id),
    onSuccess: () => {
      toast.success(t('admin.user.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['usersList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.error?.message || err.message || t('admin.user.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  // Handlers
  // const handleOpenCreate = () => {
  //   setEditingUser(null);
  //   setIsModalOpen(true);
  // };

  const handleOpenEdit = (user: any) => {
    const isProtected = user.username === 'superadmin' && userInfo?.username !== 'superadmin';
    if (isProtected) {
      toast.error('Bạn đã bị giới hạn quyền chỉnh sửa!');
      return;
    }
    setEditingUser(user);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, uname: string) => {
    const confirm = await showConfirm(t('admin.user.deleteConfirm', { username: uname }), {
      title: t('admin.user.deleteTitle'),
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
      title={t('admin.user.title')}
      // onAdd={handleOpenCreate}
      // addLabel={t('admin.user.addNew')}
      filter={
        <UserFilter
          initFormData={{
            username: inputUsername,
            email: inputEmail,
          }}
          onSearch={({ username, email }) => {
            setSearchUsername(username);
            setSearchEmail(email);
            setPage(0);
          }}
          showReset
          onReset={() => {
            setInputUsername('');
            setInputEmail('');
          }}
        />
      }
      modal={
        <UserDetailsModal
          isOpen={isModalOpen}
          user={editingUser}
          onClose={() => {
            setEditingUser(null);
            setIsModalOpen(false);
          }}
        />
      }
    >
      <DataGrid
        showTitle
        title={t('admin.user.listTitle', 'Danh sách tài khoản')}
        rows={users}
        showIndexColumn
        loading={isLoading}
        onRowClick={handleOpenEdit}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        columns={[
          {
            id: 'username',
            header: t('admin.user.username'),
            sortable: true,
            render: (user) => (
              <code>
                <strong className="d-flex align-items-center gap-1">
                  {user.username}
                  {user.username === 'admin' && <Shield size={12} className="text-primary" />}
                </strong>
              </code>
            ),
          },
          {
            id: 'email',
            header: t('common.table.email'),
            sortable: true,
            render: (user) => user.email || '-',
          },
          {
            id: 'status',
            header: t('common.table.status'),
            render: (user) => {
              const isActive = user.status === 'A';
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
            render: (user) => (
              <span className="badge badge-outline">{formatDateTimeVi(user.createdAt || '')}</span>
            ),
          },
          {
            id: 'createdBy',
            header: t('common.table.createdBy'),
            render: (user) => user.createdBy || '-',
          },
          {
            id: 'modifiedAt',
            header: t('common.table.modifiedAt'),
            sortable: true,
            render: (user) =>
              user.modifiedAt ? (
                <span className="badge badge-outline">{formatDateTimeVi(user.modifiedAt)}</span>
              ) : (
                '-'
              ),
          },
          {
            id: 'modifiedBy',
            header: t('common.table.modifiedBy'),
            sortable: true,
            render: (user) => user.modifiedBy || '-',
          },
        ]}
        showActionColumn
        actionColumnRender={(user) => {
          const isProtected = user.username === 'superadmin' && userInfo?.username !== 'superadmin';
          if (isProtected)
            return (
              <div className="cell-actions">
                <span className="badge badge-secondary cursor-not-allowed">
                  {t('common.badge.limited')}
                </span>
              </div>
            );
          return (
            <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => handleOpenEdit(user)}
                className="btn btn-outline btn-sm"
                title={t('common.action.edit')}
              >
                <Edit2 size={12} /> {t('common.action.edit')}
              </button>
              <button
                onClick={() => handleDelete(user.id || '', user.username || '')}
                className="btn btn-danger btn-sm"
                title={t('common.action.delete')}
              >
                <Trash2 size={12} /> {t('common.action.delete')}
              </button>
            </div>
          );
        }}
        pagination={{
          show: pageData.totalElements > 0,
          page,
          size,
          setPage,
          setSize,
          totalPages: pageData.totalPages,
          totalElements: pageData.totalElements,
        }}
      />
    </AdminLayout>
  );
};

export default UserManagementPage;
