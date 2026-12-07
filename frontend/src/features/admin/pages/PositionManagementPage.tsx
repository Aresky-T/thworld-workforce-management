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
import PositionDetailsModal from '../components/positions/PositionDetailsModal';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const PositionManagementPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters & Pagination state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'modifiedAt', direction: 'desc' },
    { colId: 'createdAt', direction: 'desc' },
  ]);

  // Active query parameters
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');

  // Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<any>(null);

  // Query: Fetch positions list
  const { data: positionsRes, isLoading } = useQuery({
    queryKey: ['positionsManagerList', page, size, sorts, filterCode, filterName],
    queryFn: () =>
      api.common.getAllPositionsWithFilter(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
  });

  const positionsData = positionsRes?.data?.data;
  const positionsList = positionsData?.content || [];
  const totalPages = positionsData?.totalPages || 0;
  const totalElements = positionsData?.totalElements || 0;

  const deleteMutation = useMutation({
    mutationFn: (positionId: string) => api.common.deletePosition(positionId),
    onSuccess: () => {
      toast.success(t('admin.position.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['positionsManagerList'] });
    },
    onError: (err: any) => {
      toast.error(
        err?.error?.message || err.message || t('admin.position.deleteError')
      );
    },
  });

  const handleOpenCreate = () => {
    setEditingPosition(null);
    setIsOpen(true);
  };

  const handleOpenEdit = (position: any) => {
    setEditingPosition(position);
    setIsOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    const confirm = await showConfirm(t('admin.position.deleteConfirm', { name }), {
      title: t('admin.position.deleteTitle'),
      confirmText: t('admin.position.deleteConfirmBtn'),
      cancelText: t('common.action.cancel'),
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <AdminLayout
      title={t('admin.position.title')}
      onAdd={handleOpenCreate}
      addLabel={t('admin.position.addNew')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'code',
              label: t('admin.position.code'),
              placeholder: t('admin.position.codePlaceholder'),
            },
            {
              name: 'name',
              label: t('admin.position.name'),
              placeholder: t('admin.position.namePlaceholder'),
            },
          ]}
          initialValues={{
            code: filterCode,
            name: filterName,
          }}
          onSearch={({ code, name }) => {
            setFilterCode(code);
            setFilterName(name);
            setPage(0);
          }}
          showReset
          onReset={() => {
            setFilterCode('');
            setFilterName('');
            setPage(0);
          }}
        />
      }
      modal={
        <PositionDetailsModal
          open={isOpen}
          position={editingPosition}
          onClose={() => {
            setIsOpen(false);
            setEditingPosition(null);
          }}
        />
      }
    >
      <DataGrid
        showTitle
        title={t('admin.position.listTitle', 'Danh sách chức vụ')}
        rows={positionsList}
        showIndexColumn
        showActionColumn
        loading={isLoading}
        emptyDataText={t('admin.position.noPositionsFound')}
        loadingText={t('admin.position.loadingPositions')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('admin.position.code'),
            sortable: true,
            render: (pos) => (
              <strong>
                <code>{pos.code}</code>
              </strong>
            ),
          },
          {
            id: 'name',
            header: t('admin.position.name'),
            sortable: true,
            render: (pos) => <span className="text-nowrap">{pos.name}</span>,
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (pos) => (
              <span className="badge badge-outline">{formatDateTimeVi(pos.createdAt || '')}</span>
            ),
          },
          {
            id: 'createdBy',
            header: t('common.table.createdBy'),
            render: (pos) => pos.createdBy || '-',
          },
          {
            id: 'modifiedAt',
            header: t('common.table.modifiedAt'),
            sortable: true,
            render: (pos) =>
              pos.modifiedAt && pos.modifiedAt !== pos.createdAt ? (
                <span className="badge badge-outline">
                  {formatDateTimeVi(pos.modifiedAt || '')}
                </span>
              ) : (
                '-'
              ),
          },
          {
            id: 'modifiedBy',
            header: t('common.table.modifiedBy'),
            render: (pos) =>
              pos.modifiedAt && pos.modifiedAt !== pos.createdAt ? pos.modifiedBy : '-',
          },
        ]}
        actionColumnRender={(pos) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(pos);
              }}
              className="btn btn-outline btn-sm"
              title={t('common.action.edit')}
            >
              <Edit2 size={14} /> {t('common.action.edit')}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!pos.id) return;
                handleDelete(pos.id, pos.name || '');
              }}
              className="btn btn-danger btn-sm"
              title={t('common.action.delete')}
            >
              <Trash2 size={14} /> {t('common.action.delete')}
            </button>
          </div>
        )}
        pagination={{
          page,
          size,
          setPage,
          setSize,
          totalPages,
          totalElements,
          show: totalElements > 0,
        }}
      />
    </AdminLayout>
  );
};

export default PositionManagementPage;
