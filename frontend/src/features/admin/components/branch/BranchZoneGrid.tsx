import showConfirm from '@/components/common/ConfirmModal';
import DataGrid from '@/components/common/DataGrid';
import type { ZoneResponse } from '@/types/common.types';
import React from 'react';
import { useTranslation } from 'react-i18next';

type BranchZoneGridProps = {
  isLoading: boolean;
  data: {
    zones: ZoneResponse[];
    pagination: {
      show: boolean;
      page: number;
      size: number;
      totalPages: number;
      totalElements: number;
      setPage: React.Dispatch<React.SetStateAction<number>>;
      setSize: React.Dispatch<React.SetStateAction<number>>;
    };
  };
  deleteButtonDisabled: boolean;
  onEdit: (selectedZone: ZoneResponse) => void;
  onDelete: (zoneId: string) => void;
};

const BranchZoneGrid: React.FC<BranchZoneGridProps> = ({
  isLoading,
  data,
  deleteButtonDisabled,
  onEdit,
  onDelete,
}) => {
  const { t } = useTranslation();
  return (
    <DataGrid
      rows={data.zones}
      loading={isLoading}
      loadingText={t('admin.branch.zone.loadingZones')}
      emptyDataText={t('admin.branch.zone.noZonesFound')}
      columns={[
        {
          id: 'code',
          header: t('admin.branch.zone.codeTable'),
          render: (row) => (
            <strong className="text-nowrap">
              <code>{row.code}</code>
            </strong>
          ),
        },
        {
          id: 'name',
          header: t('admin.branch.zone.nameTable'),
          render: (row) => <strong className="text-nowrap">{row.name}</strong>,
        },
        {
          id: 'capacity',
          header: t('admin.branch.zone.capacityTable'),
          render: (row) => t('admin.branch.zone.capacityText', { capacity: row.capacity ?? '-' }),
        },
        {
          id: 'status',
          header: t('common.table.status'),
          render: (row) => (
            <span className={`badge ${row.status === 'A' ? 'badge-success' : 'badge-danger'}`}>
              {row.status === 'A' ? t('common.status.active') : t('common.status.inactive')}
            </span>
          ),
        },
      ]}
      showActionColumn
      actionColumnRender={(zone) => (
        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" onClick={() => onEdit(zone)} className="btn btn-outline btn-sm">
            {t('common.action.edit')}
          </button>
          <button
            type="button"
            onClick={async () => {
              const confirm = await showConfirm(t('admin.branch.zone.deleteConfirm'), {
                title: t('admin.branch.zone.deleteTitle'),
                confirmText: t('admin.branch.zone.deleteConfirmBtn'),
                cancelText: t('common.action.cancel'),
                type: 'danger',
              });
              if (confirm) onDelete(zone.id);
            }}
            className="btn btn-danger btn-sm"
            disabled={deleteButtonDisabled}
          >
            {t('common.action.delete')}
          </button>
        </div>
      )}
      pagination={{
        show: data.pagination.show,
        page: data.pagination.page,
        size: data.pagination.size,
        totalPages: data.pagination.totalPages,
        totalElements: data.pagination.totalElements,
        setPage: data.pagination.setPage,
        setSize: data.pagination.setSize,
      }}
    />
  );
};

export default BranchZoneGrid;
