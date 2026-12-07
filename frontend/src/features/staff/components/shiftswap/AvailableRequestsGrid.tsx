import apis from '@/apis';
import showConfirm from '@/components/common/ConfirmModal';
import type { ShiftSwapResponse, WeekNavigation } from '@/features/manager/types/schedule.types';
import { useStaffStore } from '@/store/useStaffStore';
import { formatDate, formatDateTime } from '@/utils/dateHelper';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, Users } from 'lucide-react';
import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { resolveIdempotencyErrorMessage } from '@/utils/idempotency';
import DataGrid from '@/components/common/DataGrid';
import type { SortItem } from '@/types/api.types';

const AvailableRequestsGrid: React.FC<{
  week: WeekNavigation;
  handleSelect?: (request: ShiftSwapResponse) => void;
}> = ({ week, handleSelect }) => {
  const { t } = useTranslation();
  const { branchId } = useStaffStore();
  const queryClient = useQueryClient();

  // Pagination states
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

  // Fetch Available Shift Swaps (Open requests in branch)
  const { data: availableRes, isLoading } = useQuery({
    queryKey: ['availableShiftSwaps', branchId, week.startStr, week.endStr, page, size],
    queryFn: () =>
      apis.schedule.getOpenShiftSwapRequests(branchId!, week.startStr, week.endStr, {
        page: page,
        size: size,
        sort: ['createdAt,desc'],
      }),
    enabled: !!branchId,
  });
  const availableRequests = availableRes?.data?.data?.content || [];
  const availablePageData = availableRes?.data?.data?.page;

  const acceptMutation = useMutation({
    mutationFn: ({ requestId, version }: { requestId: string; version: number }) =>
      apis.schedule.acceptShiftSwapRequest(requestId, version),
    onSuccess: () => {
      toast.success(t('staff.swap.acceptSuccess'));
      queryClient.invalidateQueries({ queryKey: ['availableShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['acceptedShiftSwaps'] });
    },
    onError: (err: any) => {
      const errorCode = err?.error?.code;
      const errorMsg = err?.error?.message || err?.message || 'Error';
      if (errorCode && errorCode === 'CONFLICT_VERSION') {
        showConfirm(errorMsg, {
          type: 'warning',
          confirmText: t('manager.schedule.warningModal.refreshBtn', 'Tải lại'),
        }).then((isConfirmed) => {
          if (isConfirmed) {
            queryClient.invalidateQueries({ queryKey: ['availableShiftSwaps'] });
            queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
            queryClient.invalidateQueries({ queryKey: ['acceptedShiftSwaps'] });
          }
        });
      } else {
        const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
        toast.error(`${t('common.operationFailed')}: ${idempotencyMsg || errorMsg}`);
      }
    },
  });

  const handleAccept = async (req: ShiftSwapResponse, isSwapType: boolean) => {
    const confirmMessage = isSwapType
      ? t('staff.swap.acceptSwapConfirm')
      : t('staff.swap.acceptGiveConfirm');

    const confirm = await showConfirm(confirmMessage, {
      title: isSwapType ? t('staff.swap.acceptSwapTitle') : t('staff.swap.acceptGiveTitle'),
      confirmText: t('staff.swap.acceptConfirmBtn'),
      cancelText: t('common.action.back'),
      type: 'info',
    });
    if (confirm) {
      acceptMutation.mutate({ requestId: req.id, version: req.version ?? 0 });
    }
  };

  const renderShiftSwapType = (type?: string) => {
    return t(`staff.swap.types.${type}`);
  };

  return (
    <DataGrid
      className="mb-4"
      rows={availableRequests}
      showTitle
      title={t('staff.swap.opportunitiesTitle')}
      titleIcon={<Users size={16} className="icon-sm" />}
      showActionColumn
      showIndexColumn
      loading={isLoading}
      loadingText={t('staff.swap.loadingAvailable')}
      emptyDataText={t('staff.swap.emptyAvailable')}
      sorts={sorts}
      onSort={setSorts}
      columns={[
        {
          id: 'sender',
          header: t('staff.swap.table.sender'),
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
            <span className={`badge badge-primary`}>{renderShiftSwapType(req.swapType)}</span>
          ),
        },
        {
          id: 'swapShift',
          header: t('staff.swap.table.swapShift'),
          render: (req) => {
            const reqShift = getShiftDetails(req.requesterShiftId);
            return (
              <>
                <div className="fw-semibold">{formatDate(req.requesterWorkDate || '')}</div>
                <div className="badge badge-primary">
                  <small className="text-nowrap">
                    {reqShift?.name || req.requesterShiftId} (
                    {reqShift?.startTime ? reqShift.startTime.slice(0, 5) : 'N/A'} -{' '}
                    {reqShift?.endTime ? reqShift.endTime.slice(0, 5) : 'N/A'})
                  </small>
                </div>
              </>
            );
          },
        },
        {
          id: 'desiredShift',
          header: t('staff.swap.table.desiredShift'),
          render: (req) => {
            const desShift = getShiftDetails(req.desiredShiftId);
            return req.swapType === 'SWAP' && req.desiredShiftId ? (
              <>
                <div className="fw-semibold">{formatDate(req.desiredWorkDate || '')}</div>
                <div className="badge badge-primary">
                  <small className="text-nowrap">
                    {desShift?.name || req.desiredShiftId} (
                    {desShift?.startTime ? desShift.startTime.slice(0, 5) : 'N/A'} -{' '}
                    {desShift?.endTime ? desShift.endTime.slice(0, 5) : 'N/A'})
                  </small>
                </div>
              </>
            ) : (
              <span className="text-muted">-</span>
            );
          },
        },
        {
          id: 'expires',
          header: t('staff.swap.table.expires'),
          sortable: true,
          render: (req) => (
            <span className="text-nowrap">{formatDateTime(req.expiresAt || '')}</span>
          ),
        },
      ]}
      actionColumnRender={(req) => (
        <div className="cell-actions">
          <button
            onClick={() => handleSelect && handleSelect(req)}
            className="btn btn-outline btn-sm text-nowrap"
            title={t('common.action.view')}
          >
            <Eye size={14} /> {t('common.action.view')}
          </button>
          <button
            onClick={() => handleAccept(req, req.swapType === 'SWAP')}
            className="btn btn-success btn-sm text-nowrap d-inline-flex align-items-center gap-1"
            disabled={acceptMutation.isPending}
          >
            <Check size={14} /> {t('staff.swap.btnAccept')}
          </button>
        </div>
      )}
      pagination={{
        show: (availablePageData?.totalElements || 0) > 0,
        page: page,
        setPage: setPage,
        size: size,
        setSize: setSize,
        totalPages: availablePageData?.totalPages || 1,
        totalElements: availablePageData?.totalElements || 0,
      }}
    />
  );
};

export default AvailableRequestsGrid;
