import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Edit2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { showConfirm } from '@/components/common/ConfirmModal';
import AdminLayout from '@/layouts/AdminLayout';
import DataGrid from '@/components/common/DataGrid';
import type { ApiConnectionResponse } from '@/types/auth.types';
import ApiConnectionDetailsModal from '../components/apiconnections/ApiConnectionDetails';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';
import ApiConnectionFilter from '../components/apiconnections/ApiConnectionFilter';

export const ApiConnectionPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'service', direction: 'asc' },
    { colId: 'controller', direction: 'asc' },
    { colId: 'endpoint', direction: 'asc' },
  ]);

  // Actual search query states
  const [filterService, setFilterService] = useState('');
  const [filterController, setFilterController] = useState('');
  const [filterEndpoint, setFilterEndpoint] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [filterAccessLevel, setFilterAccessLevel] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApi, setEditingApi] = useState<ApiConnectionResponse | null>(null);

  // Fetch API connections list
  const { data: apisRes, isLoading } = useQuery({
    queryKey: [
      'apisList',
      page,
      size,
      sorts,
      filterService,
      filterController,
      filterEndpoint,
      filterMethod,
      filterAccessLevel,
    ],
    queryFn: () =>
      api.auth.getAllApiConnectionsWithFilter(
        {
          service: filterService || undefined,
          controller: filterController || undefined,
          endpoint: filterEndpoint || undefined,
          method: filterMethod || undefined,
          accessLevel: filterAccessLevel || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
  });
  const apiResData = apisRes?.data?.data;
  const apis = apiResData?.content || [];
  const pageData = apiResData
    ? { totalPages: apiResData.totalPages, totalElements: apiResData.totalElements }
    : { totalPages: 1, totalElements: 0 };

  const deleteMutation = useMutation({
    mutationFn: (connectionId: string) => api.auth.deleteApiConnection(connectionId),
    onSuccess: () => {
      toast.success(t('admin.api.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['apisList'] });
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.api.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const handleOpenCreate = () => {
    setEditingApi(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (apiItem: ApiConnectionResponse) => {
    setEditingApi(apiItem);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setEditingApi(null);
    setIsModalOpen(false);
  };

  const handleDelete = async (id: string, path: string, meth: string) => {
    const confirm = await showConfirm(
      t('admin.api.deleteConfirm', { method: meth, endpoint: path }),
      {
        title: t('admin.api.deleteTitle'),
        confirmText: t('admin.user.deleteConfirmBtn'),
        cancelText: t('common.action.cancel'),
        type: 'danger',
      }
    );
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  const methodColors: Record<string, string> = {
    GET: 'badge-success',
    POST: 'badge-primary',
    PUT: 'badge-warning',
    DELETE: 'badge-danger',
    PATCH: 'badge-secondary',
  };

  return (
    <AdminLayout
      title={t('admin.api.title')}
      onAdd={handleOpenCreate}
      addLabel={t('admin.api.addNew')}
      filter={
        <ApiConnectionFilter
          onSearch={(filters) => {
            setFilterService(filters.service || '');
            setFilterController(filters.controller || '');
            setFilterEndpoint(filters.endpoint || '');
            setFilterMethod(filters.method || '');
            setFilterAccessLevel(filters.accessLevel || '');
            setPage(0);
          }}
          onReset={() => {
            setFilterService('');
            setFilterController('');
            setFilterEndpoint('');
            setFilterMethod('');
            setFilterAccessLevel('');
            setPage(0);
          }}
        />
      }
      modal={
        <ApiConnectionDetailsModal
          isOpen={isModalOpen}
          api={editingApi}
          onClose={handleCloseModal}
        />
      }
    >
      <DataGrid
        showTitle
        title={t('admin.api.listTitle', 'Danh sách API Endpoint')}
        rows={apis}
        showIndexColumn
        showActionColumn
        loading={isLoading}
        emptyDataText={t('admin.api.noApisFound')}
        loadingText={t('admin.api.loadingApis')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'service',
            header: t('admin.api.service'),
            sortable: true,
            render: (apiItem) => apiItem.service || '-',
          },
          {
            id: 'controller',
            header: t('admin.api.controller'),
            sortable: true,
            render: (apiItem) => <small className="text-muted">{apiItem.controller || '-'}</small>,
          },
          {
            id: 'method',
            header: t('admin.api.method'),
            sortable: true,
            render: (apiItem) => (
              <span
                className={`badge ${methodColors[apiItem.method || ''] || 'badge-outline'}`}
                style={{ minWidth: '60px', textAlign: 'center' }}
              >
                {apiItem.method || 'ALL'}
              </span>
            ),
          },
          {
            id: 'endpoint',
            header: t('admin.api.endpoint'),
            sortable: true,
            render: (apiItem) => <code>{apiItem.endpoint}</code>,
          },
          {
            id: 'accessLevel',
            header: t('admin.api.accessLevel'),
            sortable: true,
            render: (apiItem) => (
              <span className="badge badge-outline">
                {t(`admin.api.level${apiItem.accessLevel}`)}
              </span>
            ),
          },
        ]}
        actionColumnRender={(apiItem) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(apiItem);
              }}
              className="btn btn-outline btn-sm"
              title={t('common.action.edit')}
            >
              <Edit2 size={12} /> {t('common.action.edit')}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                const { id, endpoint, method } = apiItem;
                if (!id || !endpoint || !method) return;
                handleDelete(id, endpoint, method);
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

export default ApiConnectionPage;
