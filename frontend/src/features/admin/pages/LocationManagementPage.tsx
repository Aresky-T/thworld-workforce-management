import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Edit2, Trash2, MapPin } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import AdminLayout from '@/layouts/AdminLayout';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';
import LocationDetailsModal from '../components/location/LocationDetailsModal';

export const LocationManagementPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([{ colId: 'createdAt', direction: 'desc' }]);

  // Actual search query states
  const [filterName, setFilterName] = useState('');
  const [filterLevel, setFilterLevel] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<any>(null);

  // Fetch locations list
  const { data: locationsRes, isLoading } = useQuery({
    queryKey: ['locationsList', page, size, sorts, filterName, filterLevel],
    queryFn: () =>
      api.common.getAllLocationsWithFilter(
        { nameVn: filterName || undefined, level: filterLevel || undefined },
        { page, size, sort: buildSortParam(sorts) }
      ),
  });
  const locationsResData = locationsRes?.data?.data;
  const locations = locationsResData?.content || [];
  const pageData = {
    totalPages: locationsResData?.totalPages || 1,
    totalElements: locationsResData?.totalElements || 0,
  };

  // Fetch parent locations (all locations without pagination for dropdown)
  const { data: parentLocationsRes } = useQuery({
    queryKey: ['locationsParentAll'],
    queryFn: () => api.common.getAllLocationsWithFilter({}, { page: 0, size: 200 }),
  });

  const parentLocations = useMemo(
    () => parentLocationsRes?.data?.data?.content || [],
    [parentLocationsRes]
  );

  // Mutations
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.common.deleteLocation(id),
    onSuccess: () => {
      toast.success(t('admin.location.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['locationsList'] });
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.location.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingLocation(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (loc: any) => {
    setEditingLocation(loc);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setEditingLocation(null);
    setIsModalOpen(false);
  };

  const handleDelete = async (id: string, nameVn: string) => {
    const confirm = await showConfirm(t('admin.location.deleteConfirm', { name: nameVn }), {
      title: t('admin.location.deleteTitle'),
      confirmText: t('admin.location.deleteConfirmBtn'),
      cancelText: t('common.action.cancel'),
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  const getLevelLabel = (lvl: string) => {
    switch (lvl) {
      case 'CTR':
        return t('admin.location.levels.CTR');
      case 'PRO':
        return t('admin.location.levels.PRO');
      case 'CTY':
        return t('admin.location.levels.CTY');
      case 'DIS':
        return t('admin.location.levels.DIS');
      case 'WAR':
        return t('admin.location.levels.WAR');
      case 'STR':
        return t('admin.location.levels.STR');
      case 'HOU':
        return t('admin.location.levels.HOU');
      default:
        return lvl;
    }
  };

  return (
    <AdminLayout
      title={t('admin.location.title')}
      onAdd={handleOpenCreate}
      addLabel={t('admin.location.addNew')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'nameVn',
              label: t('admin.location.nameVn'),
              placeholder: t('admin.location.nameVnPlaceholder') || '',
            },
            {
              name: 'level',
              label: t('admin.location.level'),
              type: 'select',
              options: [
                { label: t('admin.location.allLevels'), value: '' },
                { label: t('admin.location.levelOptions.CTR'), value: 'CTR' },
                { label: t('admin.location.levelOptions.PRO'), value: 'PRO' },
                { label: t('admin.location.levelOptions.CTY'), value: 'CTY' },
                { label: t('admin.location.levelOptions.DIS'), value: 'DIS' },
                { label: t('admin.location.levelOptions.WAR'), value: 'WAR' },
                { label: t('admin.location.levelOptions.STR'), value: 'STR' },
                { label: t('admin.location.levelOptions.HOU'), value: 'HOU' },
              ],
            },
          ]}
          initialValues={{
            nameVn: filterName,
            level: filterLevel,
          }}
          onSearch={({ nameVn, level }) => {
            setFilterName(nameVn);
            setFilterLevel(level);
            setPage(0);
          }}
          showReset
          onReset={() => {
            setFilterName('');
            setFilterLevel('');
            setPage(0);
          }}
        />
      }
      modal={
        <LocationDetailsModal
          isOpen={isModalOpen}
          location={editingLocation}
          parents={parentLocations}
          onClose={handleCloseModal}
        />
      }
    >
      <DataGrid
        showTitle
        title={t('admin.location.listTitle', 'Danh sách địa điểm')}
        rows={locations}
        showIndexColumn
        showActionColumn
        loading={isLoading}
        emptyDataText={t('admin.location.noLocationsFound')}
        loadingText={t('admin.location.loadingLocations')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'nameVn',
            header: t('admin.location.nameVnTable'),
            sortable: true,
            render: (loc) => <strong className="text-nowrap">{loc.nameVn}</strong>,
          },
          {
            id: 'nameEn',
            header: t('admin.location.nameEnTable'),
            sortable: true,
            render: (loc) => <span className="text-nowrap">{loc.nameEn}</span>,
          },
          {
            id: 'level',
            header: t('admin.location.level'),
            sortable: true,
            render: (loc) => (
              <span className="badge bg-secondary">{getLevelLabel(loc.level || '')}</span>
            ),
          },
          {
            id: 'parentId',
            header: t('admin.location.belongsTo'),
            render: (loc: any) =>
              loc.parent ? (
                <span className="d-inline-flex align-items-center gap-1">
                  <MapPin size={12} className="text-primary" /> {loc.parent.nameVn}
                </span>
              ) : (
                <span className="text-muted">-</span>
              ),
          },
        ]}
        actionColumnRender={(loc) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(loc);
              }}
              className="btn btn-outline btn-sm"
              title={t('common.action.edit') || ''}
            >
              <Edit2 size={12} /> {t('common.action.edit')}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!loc.id) return;
                handleDelete(loc.id, loc.nameVn || '');
              }}
              className="btn btn-danger btn-sm"
              title={t('common.action.delete') || ''}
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

export default LocationManagementPage;
