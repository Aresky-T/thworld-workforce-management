import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import { MapPinCheckInside } from 'lucide-react';
import { formatDateTime } from '@/utils/dateHelper';
import { useTranslation } from 'react-i18next';
import { useStaffStore } from '@/store/useStaffStore';
import Modal from '@/components/common/Modal';
import AdminLayout from '@/layouts/AdminLayout';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const ZoneManagementPage = () => {
  const { t } = useTranslation();
  const branchId = useStaffStore().branchId;

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([{ colId: 'createdAt', direction: 'desc' }]);

  // Actual search query states
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState<number>(10);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'A' | 'D'>('A');

  // Fetch zones list for active branch
  const { data: zonesRes, isLoading } = useQuery({
    queryKey: [
      'branchZonesManager',
      branchId,
      page,
      size,
      sorts,
      filterCode,
      filterName,
      filterStatus,
    ],
    queryFn: () =>
      api.common.getAllZonesWithFilter(
        {
          branchId: branchId,
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
    enabled: !!branchId,
  });
  const zonesResData = zonesRes?.data?.data;
  const zones = zonesResData?.content || [];
  const pageData = {
    totalPages: zonesResData?.totalPages || 1,
    totalElements: zonesResData?.totalElements || 0,
  };

  const handleOpenEdit = (zone: any) => {
    setCode(zone.code || '');
    setName(zone.name || '');
    setCapacity(zone.capacity || 10);
    setDescription(zone.description || '');
    setStatus(zone.status || 'A');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  return (
    <AdminLayout
      title={t('manager.zones.title')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'code',
              label: t('manager.zones.code'),
              placeholder: t('manager.zones.placeholderCode'),
            },
            {
              name: 'name',
              label: t('manager.zones.name'),
              placeholder: t('manager.zones.placeholderName'),
            },
            {
              name: 'status',
              label: t('common.table.status'),
              type: 'select',
              options: [
                { label: t('common.status.all'), value: '' },
                { label: t('common.status.active'), value: 'A' },
                { label: t('common.status.inactive'), value: 'D' },
              ],
            },
          ]}
          initialValues={{
            code: filterCode,
            name: filterName,
            status: filterStatus,
          }}
          onSearch={(filters) => {
            setFilterCode(filters.code || '');
            setFilterName(filters.name || '');
            setFilterStatus(filters.status || '');
            setPage(0);
          }}
          showReset
          onReset={() => {
            setFilterCode('');
            setFilterName('');
            setFilterStatus('');
            setPage(0);
          }}
        />
      }
      modal={
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={t('manager.zones.detailTitle', { name })}
          size="md"
          readOnly={true}
          closeOnOverlayClick={true}
        >
          <fieldset
            disabled
            className="d-flex flex-column gap-3"
            style={{ border: 'none', padding: 0, margin: 0 }}
          >
            <div className="form-item">
              <label>{t('manager.zones.code')}</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder={t('manager.zones.placeholderCode')}
              />
            </div>

            <div className="form-item">
              <label>{t('manager.zones.name')}</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('manager.zones.placeholderName')}
              />
            </div>

            <div className="form-item">
              <label>{t('manager.zones.capacity')}</label>
              <input
                type="number"
                required
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                placeholder="10"
              />
            </div>

            <div className="form-item">
              <label>{t('manager.zones.descriptionLabel')}</label>
              <textarea
                className="form-control"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('manager.zones.desc')}
              />
            </div>

            <div className="form-item">
              <label>{t('common.table.status')}</label>
              <select
                className="form-control"
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
              >
                <option value="A">{t('common.status.active')}</option>
                <option value="D">{t('common.status.inactive')}</option>
              </select>
            </div>
          </fieldset>
        </Modal>
      }
    >
      <DataGrid
        rows={zones}
        loading={isLoading}
        showIndexColumn
        showActionColumn
        actionColumnHeader={t('common.table.actions')}
        emptyDataText={t('manager.zones.empty')}
        loadingText={t('manager.zones.loading')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('manager.zones.code'),
            sortable: true,
            render: (zone: any) => (
              <code>
                <strong>{zone.code}</strong>
              </code>
            ),
          },
          {
            id: 'name',
            header: t('manager.zones.name'),
            sortable: true,
            render: (zone: any) => (
              <strong className="d-flex text-nowrap align-items-center gap-3">
                <MapPinCheckInside size={14} className="text-primary" /> {zone.name}
              </strong>
            ),
          },
          {
            id: 'status',
            header: t('common.table.status'),
            sortable: true,
            render: (zone: any) => {
              const isActive = zone.status === 'A';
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
            render: (zone: any) => (
              <span className="badge badge-outline">{formatDateTime(zone.createdAt || '')}</span>
            ),
          },
        ]}
        actionColumnRender={(zone: any) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(zone);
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
    </AdminLayout>
  );
};

export default ZoneManagementPage;
