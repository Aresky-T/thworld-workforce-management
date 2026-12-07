import showConfirm from '@/components/common/ConfirmModal';
import DataGrid from '@/components/common/DataGrid';
import type { ShiftResponse } from '@/types/common.types';
import React from 'react';
import { useTranslation } from 'react-i18next';

type BranchShiftGridProps = {
  isLoading: boolean;
  data: {
    shifts: ShiftResponse[];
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
  onEdit: (selectedShift: ShiftResponse) => void;
  onDelete: (shiftId: string) => void;
};

const BranchShiftGrid: React.FC<BranchShiftGridProps> = ({
  isLoading,
  data,
  onEdit,
  deleteButtonDisabled,
  onDelete,
}) => {
  const { t } = useTranslation();
  const renderShiftType = (type: string) => {
    switch (type) {
      case 'MORNING':
        return (
          <span className="badge badge-outline">{t('admin.branch.shift.typeOption.MORNING')}</span>
        );
      case 'AFTERNOON':
        return (
          <span className="badge badge-outline">
            {t('admin.branch.shift.typeOption.AFTERNOON')}
          </span>
        );
      case 'NIGHT':
        return (
          <span className="badge badge-outline">{t('admin.branch.shift.typeOption.NIGHT')}</span>
        );
      default:
        return <span className="badge badge-outline">{type}</span>;
    }
  };

  return (
    <DataGrid
      rows={data.shifts}
      loading={isLoading}
      loadingText={t('admin.branch.shift.loadingShifts')}
      emptyDataText={t('admin.branch.shift.noShiftsFound')}
      columns={[
        {
          id: 'code',
          header: t('admin.branch.shift.codeTable'),
          render: (shift) => (
            <strong className="text-nowrap">
              <code>{shift.code}</code>
            </strong>
          ),
        },
        {
          id: 'name',
          header: t('admin.branch.shift.nameTable'),
          render: (shift) => (
            <span className="text-nowrap">
              <strong>{shift.name}</strong>
            </span>
          ),
        },
        {
          id: 'startTime',
          header: t('admin.branch.shift.timeTable'),
          render: (shift) => (
            <span className="badge badge-primary">
              {shift.startTime?.slice(0, 5)} - {shift.endTime?.slice(0, 5)}
            </span>
          ),
        },
        {
          id: 'durationHours',
          header: t('admin.branch.shift.hoursTable'),
          render: (shift) => <span>{shift.durationHours}h</span>,
        },
        {
          id: 'shiftType',
          header: t('admin.branch.shift.typeTable'),
          render: (shift) => <small>{renderShiftType(shift.shiftType || '')}</small>,
        },
        {
          id: 'status',
          header: t('common.table.status'),
          render: (shift) => (
            <span className={`badge ${shift.status === 'A' ? 'badge-success' : 'badge-danger'}`}>
              {shift.status === 'A' ? t('common.status.active') : t('common.status.inactive')}
            </span>
          ),
        },
      ]}
      showActionColumn
      actionColumnRender={(shift) => (
        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" onClick={() => onEdit(shift)} className="btn btn-outline btn-sm">
            {t('common.action.edit')}
          </button>
          <button
            type="button"
            onClick={async () => {
              const confirm = await showConfirm(t('admin.branch.shift.deleteConfirm'), {
                title: t('admin.branch.shift.deleteTitle'),
                confirmText: t('admin.branch.shift.deleteConfirmBtn'),
                cancelText: t('common.action.cancel'),
                type: 'danger',
              });
              if (confirm) onDelete(shift.id);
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

export default BranchShiftGrid;
