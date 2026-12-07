import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Edit2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { showConfirm } from '@/components/common/ConfirmModal';
import AdminLayout from '@/layouts/AdminLayout';
import DataGrid from '@/components/common/DataGrid';
import type { PortalResponse, ViewFunctionResponse } from '@/types/auth.types';
import ViewFuncDetailsModal from '../components/viewfunctions/ViewFuncDetailsModal';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';
import ViewFuncFilter from '../components/viewfunctions/ViewFuncFilter';

export const ViewFunctionPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'portalCode', direction: 'asc' },
    { colId: 'funcType', direction: 'asc' },
    { colId: 'sortOrder', direction: 'asc' },
    { colId: 'code', direction: 'asc' },
  ]);

  // Filter states
  const [filterCode, setFilterCode] = useState('');
  const [filterNameVi, setFilterNameVi] = useState('');
  const [filterRoutePath, setFilterRoutePath] = useState('');
  const [filterPortalId, setFilterPortalId] = useState('');
  const [filterFuncType, setFilterFuncType] = useState('');
  const [filterAccessLevel, setFilterAccessLevel] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingView, setEditingView] = useState<ViewFunctionResponse | null>(null);

  // Query portals list for filters and modal options
  const { data: portalsData } = useQuery({
    queryKey: ['activePortals'],
    queryFn: () => api.auth.getActivePortals(),
  });
  const portals: PortalResponse[] = portalsData?.data?.data || [];

  // Query paginated view functions list
  const { data: viewFunctionsData, isLoading: isViewFunctionsLoading } = useQuery({
    queryKey: [
      'viewFunctions',
      page,
      size,
      sorts,
      filterCode,
      filterNameVi,
      filterRoutePath,
      filterStatus,
      filterAccessLevel,
      filterPortalId,
      filterFuncType,
    ],
    queryFn: () =>
      api.auth.getAllViewFunctionsWithFilter(
        {
          code: filterCode || undefined,
          nameVi: filterNameVi || undefined,
          routePath: filterRoutePath || undefined,
          status: filterStatus || undefined,
          accessLevel: filterAccessLevel || undefined,
          portalId: filterPortalId || undefined,
          funcType: filterFuncType || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
  });
  const viewFunctionsPage = viewFunctionsData?.data?.data;
  const viewFunctions = viewFunctionsPage?.content || [];
  const pageData = viewFunctionsPage
    ? { totalPages: viewFunctionsPage.totalPages, totalElements: viewFunctionsPage.totalElements }
    : { totalPages: 0, totalElements: 0 };

  const deleteMutation = useMutation({
    mutationFn: (viewFunctionId: string) => api.auth.deleteViewFunctionById(viewFunctionId),
    onSuccess: () => {
      toast.success(t('admin.viewFunction.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['viewFunctions'] });
      queryClient.invalidateQueries({ queryKey: ['allViewFunctionsList'] });
    },
    onError: (err: any) => {
      const errMsg = err?.response?.data?.message || err?.message || 'Error deleting view function';
      toast.error(`${t('common.operationFailed')}: ${errMsg}`);
    },
  });

  const handleOpenCreate = () => {
    setEditingView(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (vf: ViewFunctionResponse) => {
    setEditingView(vf);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingView(null);
  };

  const handleDelete = async (id: string, codeStr: string) => {
    const confirm = await showConfirm(t('admin.viewFunction.deleteConfirm', { code: codeStr }), {
      title: t('admin.viewFunction.deleteTitle'),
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
      title={t('admin.viewFunction.title')}
      addLabel={t('admin.viewFunction.create')}
      onAdd={handleOpenCreate}
      filter={
        <ViewFuncFilter
          portals={portals}
          onSearch={(filters) => {
            setFilterCode(filters.code || '');
            setFilterNameVi(filters.nameVi || '');
            setFilterRoutePath(filters.routePath || '');
            setFilterPortalId(filters.portalId || '');
            setFilterFuncType(filters.funcType || '');
            setFilterAccessLevel(filters.accessLevel || '');
            setFilterStatus(filters.status || '');
            setPage(0);
          }}
          onReset={() => {
            setFilterCode('');
            setFilterNameVi('');
            setFilterRoutePath('');
            setFilterPortalId('');
            setFilterFuncType('');
            setFilterAccessLevel('');
            setFilterStatus('');
            setPage(0);
          }}
        />
      }
      modal={
        <ViewFuncDetailsModal
          isOpen={isModalOpen}
          viewFunction={editingView}
          portals={portals}
          onClose={handleCloseModal}
        />
      }
    >
      <DataGrid
        showTitle
        title={t('admin.viewFunction.listTitle', 'Danh sách giao diện chức năng')}
        rows={viewFunctions}
        showIndexColumn
        showActionColumn
        loading={isViewFunctionsLoading}
        emptyDataText={t('admin.viewFunction.noFunctionsFound')}
        loadingText={t('admin.viewFunction.loadingFunctions')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('admin.viewFunction.codeLabel'),
            sortable: true,
            render: (vf) => (
              <strong>
                <code>{vf.code}</code>
              </strong>
            ),
          },
          {
            id: 'nameVi',
            header: 'Tên (VI / EN)',
            sortable: true,
            render: (vf) => (
              <div>
                <strong className="text-nowrap">{vf.nameVi}</strong>
                {vf.nameEn && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{vf.nameEn}</div>
                )}
              </div>
            ),
          },
          {
            id: 'routePath',
            header: 'Route Path',
            sortable: true,
            render: (vf) =>
              vf.routePath ? (
                <code>{vf.routePath}</code>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>—</span>
              ),
          },
          {
            id: 'funcType',
            header: 'Loại',
            sortable: true,
            render: (vf) => (
              <span
                className={`badge ${
                  vf.funcType === 'MENU_GROUP' ? 'badge-outline' : 'badge-primary'
                }`}
              >
                {t(`admin.viewFunction.funcType.${vf.funcType}`)}
              </span>
            ),
          },
          {
            id: 'portalCode',
            header: 'Portal',
            render: (vf) =>
              vf.portalCode ? (
                <span className="badge badge-outline">{vf.portalCode}</span>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>—</span>
              ),
          },
          {
            id: 'sortOrder',
            header: 'Thứ tự',
            sortable: true,
            render: (vf) => vf.sortOrder ?? '-',
          },
          {
            id: 'accessLevel',
            header: t('admin.viewFunction.accessLevelLabel'),
            sortable: true,
            render: (vf) => (
              <span className="badge badge-outline">
                {t(`admin.viewFunction.accessLevel.${vf.accessLevel}`)}
              </span>
            ),
          },
          {
            id: 'status',
            header: t('admin.viewFunction.statusLabel'),
            sortable: true,
            render: (vf) => (
              <span className={`badge ${vf.status === 'A' ? 'badge-success' : 'badge-secondary'}`}>
                {t(`admin.viewFunction.status.${vf.status}`)}
              </span>
            ),
          },
        ]}
        actionColumnRender={(vf) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className="btn btn-sm btn-outline"
              title={t('common.action.edit')}
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(vf);
              }}
            >
              <Edit2 size={12} /> {t('common.action.edit')}
            </button>
            <button
              className="btn btn-sm btn-danger"
              title={t('common.action.delete')}
              onClick={(e) => {
                e.stopPropagation();
                if (!vf || !vf.id || !vf.code) return;
                handleDelete(vf.id, vf.code);
              }}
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

export default ViewFunctionPage;
