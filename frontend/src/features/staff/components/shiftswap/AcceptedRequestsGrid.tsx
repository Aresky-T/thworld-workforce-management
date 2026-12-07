import apis from '@/apis';
import { buildSortParam } from '@/apis/config';
import DataGrid from '@/components/common/DataGrid';
import type { ShiftSwapResponse, WeekNavigation } from '@/features/manager/types/schedule.types';
import { useStaffStore } from '@/store/useStaffStore';
import type { SortItem } from '@/types/api.types';
import { formatDate, formatDateTime } from '@/utils/dateHelper';
import { translateSwapStatus } from '@/utils/schedule';
import { useQuery } from '@tanstack/react-query';
import { CheckSquare, Eye } from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

const AcceptedRequestsGrid: React.FC<{
  week: WeekNavigation;
  handleSelect?: (request: ShiftSwapResponse) => void;
}> = ({ week, handleSelect }) => {
  const { t } = useTranslation();
  const { id: staffId, branchId } = useStaffStore();

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([]);

  // 1. Fetch Master shifts for dropdown/rendering mapping
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', branchId],
    queryFn: () =>
      apis.common.getAllShiftsWithFilter(
        { branchId: branchId, status: 'A' },
        { page: 0, size: 100 }
      ),
    enabled: !!branchId,
  });
  const shiftsCache = shiftsRes?.data?.data?.content || [];

  // Helper mapping: shiftId/code -> shift details
  const getShiftDetails = (shiftId: any) => {
    return shiftsCache.find((s: any) => s.id === shiftId || s.code === shiftId);
  };

  // Fetch Accepted Shift Swaps
  const { data: acceptedSwapsRes, isLoading: isAcceptedSwapsLoading } = useQuery({
    queryKey: ['acceptedShiftSwaps', staffId, week.startStr, week.endStr, page, size, sorts],
    queryFn: () =>
      apis.schedule.getAcceptedShiftSwapRequests(
        staffId || '',
        week.startStr,
        week.endStr,
        {},
        {
          page: page,
          size: size,
          sort: buildSortParam(sorts),
        }
      ),
    enabled: !!staffId,
  });
  const acceptedSwaps = acceptedSwapsRes?.data?.data?.content || [];
  const acceptedSwapsPageData = acceptedSwapsRes?.data?.data?.page;

  const renderShiftSwapType = (type?: string) => {
    return t(`staff.swap.types.${type}`);
  };

  const renderShiftColumn = (workDate: string, shiftId: string) => {
    const shift = getShiftDetails(shiftId);
    return (
      <>
        <div className="fw-semibold">{formatDate(workDate || '')}</div>
        <div className="badge badge-primary">
          <small className="text-nowrap">
            {shift?.name} ({shift?.startTime ? shift.startTime.slice(0, 5) : 'N/A'} -{' '}
            {shift?.endTime ? shift.endTime.slice(0, 5) : 'N/A'})
          </small>
        </div>
      </>
    );
  };

  return (
    <DataGrid
      className="mb-4"
      rows={acceptedSwaps}
      showTitle
      title={t('staff.swap.acceptedSwapsTitle')}
      titleIcon={<CheckSquare size={16} className="icon-sm" />}
      showActionColumn
      loading={isAcceptedSwapsLoading}
      loadingText={t('staff.swap.loadingAccepted')}
      emptyDataText={t('staff.swap.emptyAccepted')}
      multiSort
      sorts={sorts}
      onSort={setSorts}
      columns={[
        {
          id: 'owner',
          header: t('staff.swap.tableAccepted.owner'),
          sortable: true,
          render: (req) => (
            <>
              <strong className="text-nowrap">{req.requesterName}</strong>
              <br />
              <small className="text-muted">{req.requesterCode}</small>
            </>
          ),
        },
        {
          id: 'type',
          header: t('staff.swap.table.type'),
          sortable: true,
          render: (req) => (
            <span className="badge badge-primary">{renderShiftSwapType(req.swapType)}</span>
          ),
        },
        {
          id: 'requesterShift',
          header: t('staff.swap.tableAccepted.requesterShift'),
          render: (req) =>
            renderShiftColumn(req.requesterWorkDate || '', req.requesterShiftId || ''),
        },
        {
          id: 'desiredShift',
          header: t('staff.swap.tableAccepted.desiredShift'),
          render: (req) =>
            req.swapType === 'SWAP' && req.desiredShiftId ? (
              renderShiftColumn(req.desiredWorkDate || '', req.desiredShiftId)
            ) : (
              <span className="text-muted">-</span>
            ),
        },
        {
          id: 'acceptedAt',
          header: t('staff.swap.table.acceptedAt'),
          sortable: true,
          render: (req) => (
            <span className="text-nowrap">
              {req.acceptedAt ? formatDateTime(req.acceptedAt) : '-'}
            </span>
          ),
        },
        {
          id: 'expiresAt',
          header: t('staff.swap.table.expires'),
          sortable: true,
          render: (req) => (
            <span className="text-nowrap">
              {req.expiresAt ? formatDateTime(req.expiresAt) : '-'}
            </span>
          ),
        },
        {
          id: 'approvedAt',
          header: t('common.table.approvedAt'),
          render: (req) => (
            <span className="text-nowrap">
              {req.approvedAt ? formatDateTime(req.approvedAt) : '-'}
            </span>
          ),
        },
        {
          id: 'approvedBy',
          header: t('common.table.approvedBy'),
          render: (req) => <span className="text-nowrap">{req.approvedBy || '-'}</span>,
        },
        {
          id: 'status',
          header: t('staff.swap.table.status'),
          render: (req) => {
            const swapStatus = translateSwapStatus(req.status || '');
            return <span className={`badge ${swapStatus.badgeClass}`}>{swapStatus.text}</span>;
          },
        },
      ]}
      actionColumnRender={(req) => (
        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => handleSelect && handleSelect(req)}
            className="btn btn-outline btn-sm text-nowrap"
            title={t('common.action.view')}
          >
            <Eye size={14} /> {t('common.action.view')}
          </button>
        </div>
      )}
      pagination={{
        show: (acceptedSwapsPageData?.totalElements || 0) > 0,
        page: page,
        setPage: setPage,
        size: size,
        setSize: setSize,
        totalPages: acceptedSwapsPageData?.totalPages || 1,
        totalElements: acceptedSwapsPageData?.totalElements || 0,
      }}
    />
  );
};

export default AcceptedRequestsGrid;
