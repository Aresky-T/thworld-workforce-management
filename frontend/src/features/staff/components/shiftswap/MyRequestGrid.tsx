import apis from '@/apis';
import showConfirm from '@/components/common/ConfirmModal';
import type { ShiftSwapResponse, WeekNavigation } from '@/features/manager/types/schedule.types';
import { useStaffStore } from '@/store/useStaffStore';
import type { ShiftResponse } from '@/types/common.types';
import { formatDate, formatDateTime } from '@/utils/dateHelper';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleX, Eye, Trash2, User } from 'lucide-react';
import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { resolveIdempotencyErrorMessage } from '@/utils/idempotency';
import { translateSwapStatus } from '@/utils/schedule';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';
import DataGrid from '@/components/common/DataGrid';

const MyRequestGrid: React.FC<{
  week: WeekNavigation;
  handleSelect?: (request: ShiftSwapResponse) => void;
}> = ({ week, handleSelect }) => {
  const { t } = useTranslation();
  const { id: staffId, branchId } = useStaffStore();

  const queryClient = useQueryClient();

  // Week Navigator State: current Monday

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([]);

  // Fetch Master shifts for dropdown/rendering mapping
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

  // Fetch My Shift Swaps
  const { data: mySwapsRes, isLoading: isMySwapsLoading } = useQuery({
    queryKey: ['myShiftSwaps', staffId, week.startStr, week.endStr, page, size, sorts],
    queryFn: () =>
      apis.schedule.getShiftSwapRequestsForStaff(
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
  const mySwaps = mySwapsRes?.data?.data?.content || [];
  const mySwapsPageData = mySwapsRes?.data?.data?.page;

  const cancelMutation = useMutation({
    mutationFn: ({ requestId, version }: { requestId: string; version: number }) =>
      apis.schedule.cancelShiftSwapRequest(requestId, version),
    onSuccess: () => {
      toast.success(t('staff.swap.cancelSuccess'));
      queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['availableShiftSwaps'] });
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
            queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
            queryClient.invalidateQueries({ queryKey: ['availableShiftSwaps'] });
          }
        });
      } else {
        const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
        toast.error(`${t('staff.swap.cancelFail')}: ${idempotencyMsg || errorMsg}`);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ requestId, version }: { requestId: string; version: number }) =>
      apis.schedule.deleteShiftSwapRequest(requestId, version),
    onSuccess: () => {
      toast.success(t('staff.swap.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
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
            queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
          }
        });
      } else {
        toast.error(`${t('staff.swap.deleteFail')}: ${errorMsg}`);
      }
    },
  });

  const handleCancel = async (req: ShiftSwapResponse) => {
    const confirm = await showConfirm(t('staff.swap.cancelConfirm'), {
      title: t('staff.swap.cancelTitle'),
      confirmText: t('staff.swap.cancelConfirmBtn'),
      cancelText: t('common.action.back'),
      type: 'warning',
    });
    if (confirm) {
      cancelMutation.mutate({ requestId: req.id, version: req.version ?? 0 });
    }
  };

  const handleDelete = async (req: ShiftSwapResponse) => {
    const confirm = await showConfirm(t('staff.swap.deleteConfirm'), {
      title: t('staff.swap.deleteTitle'),
      confirmText: t('staff.swap.deleteConfirmBtn'),
      cancelText: t('common.action.back'),
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate({ requestId: req.id, version: req.version ?? 0 });
    }
  };

  const renderShiftTimeRange = (shift?: ShiftResponse): string => {
    if (!shift) return 'N/A';
    const shiftStart = shift?.startTime ? shift.startTime.slice(0, 5) : 'N/A';
    const shiftEnd = shift?.endTime ? shift.endTime.slice(0, 5) : 'N/A';
    return `${shiftStart} - ${shiftEnd}`;
  };

  const renderShiftSwapType = (type?: string) => {
    return t(`staff.swap.types.${type}`);
  };

  return (
    <DataGrid
      className="mb-4"
      rows={mySwaps}
      showActionColumn
      sorts={sorts}
      onSort={setSorts}
      showTitle
      title={t('staff.swap.mySwapsTitle')}
      titleIcon={<User size={16} className="icon-sm" />}
      loading={isMySwapsLoading}
      loadingText={t('staff.swap.loadingMy')}
      emptyDataText={t('staff.swap.emptyMy')}
      columns={[
        {
          id: 'type',
          header: t('staff.swap.table.type'),
          render: (req) => (
            <span className="badge badge-primary">{renderShiftSwapType(req.swapType)}</span>
          ),
        },
        {
          id: 'targetShift',
          header: t('staff.swap.tableMy.targetShift'),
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
          header: t('staff.swap.tableMy.desShift'),
          render: (req) => {
            if (req.swapType !== 'SWAP' || !req.desiredShiftId) {
              return <span className="text-muted">-</span>;
            }
            const desShift = getShiftDetails(req.desiredShiftId);
            return (
              <>
                <div className="fw-semibold">{formatDate(req.desiredWorkDate || '')}</div>
                <div className="badge badge-primary">
                  <small className="text-nowrap">
                    {desShift?.name || req.desiredShiftId} ({renderShiftTimeRange(desShift)})
                  </small>
                </div>
              </>
            );
          },
        },
        {
          id: 'accepter',
          header: t('staff.swap.table.accepter'),
          render: (req) =>
            req.targetStaffName ? (
              <>
                <strong className="text-nowrap">{req.targetStaffName}</strong>
                <br />
                <small className="text-muted">{req.targetStaffCode}</small>
              </>
            ) : (
              <span className="text-muted">-</span>
            ),
        },
        {
          id: 'acceptedAt',
          header: t('staff.swap.table.acceptedAt'),
          render: (req) => (
            <span className="text-nowrap">{formatDateTime(req.acceptedAt || '')}</span>
          ),
        },
        {
          id: 'createdAt',
          header: t('common.table.createdAt'),
          render: (req) => (
            <span className="text-nowrap">{formatDateTime(req.createdAt || '')}</span>
          ),
        },
        {
          id: 'expiresAt',
          header: t('staff.swap.table.expires'),
          render: (req) => (
            <span className="text-nowrap">{formatDateTime(req.expiresAt || '')}</span>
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
          header: t('staff.swap.tableMy.status'),
          render: (req) => {
            const statusInfo = translateSwapStatus(req.status || '');
            return <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.text}</span>;
          },
        },
      ]}
      actionColumnRender={(req) => {
        const canCancel = req.status === 'OPEN';
        const canDelete = req.status === 'CANCELLED';

        return (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => handleSelect && handleSelect(req)}
              className="btn btn-outline btn-sm text-nowrap"
              title={t('common.action.view')}
            >
              <Eye size={14} /> {t('common.action.view')}
            </button>
            {canCancel && (
              <button
                onClick={() => handleCancel(req)}
                className="btn btn-warning btn-sm text-nowrap"
                title={t('staff.swap.cancelTitle')}
                disabled={cancelMutation.isPending}
              >
                <CircleX size={14} /> {t('common.action.cancel')}
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => handleDelete(req)}
                className="btn btn-danger btn-sm text-nowrap"
                title={t('staff.swap.deleteTitle')}
              >
                <Trash2 size={14} /> {t('common.action.delete')}
              </button>
            )}
          </div>
        );
      }}
      pagination={{
        show: (mySwapsPageData?.totalElements || 0) > 0,
        page: page,
        setPage: setPage,
        size: size,
        setSize: setSize,
        totalPages: mySwapsPageData?.totalPages || 1,
        totalElements: mySwapsPageData?.totalElements || 0,
      }}
    />
  );
};

export default MyRequestGrid;
