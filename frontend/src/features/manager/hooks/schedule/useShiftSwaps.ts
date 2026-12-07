import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useStaffStore } from '@/store/useStaffStore';
import { resolveIdempotencyErrorMessage } from '@/utils/idempotency';
import showConfirm from '@/components/common/ConfirmModal';

export const useShiftSwaps = (
  startStr: string,
  endStr: string,
  status: string,
  enabled: boolean
) => {
  const branchId = useStaffStore().branchId;
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const { data: shiftSwapsRes, isLoading: isSwapsLoading } = useQuery({
    queryKey: ['shiftSwaps', branchId, startStr, endStr, status],
    queryFn: () =>
      api.schedule.getBranchShiftSwapRequestsForManager(
        branchId!,
        startStr,
        endStr,
        status
      ),
    enabled: !!branchId && enabled,
  });
  const shiftSwaps = shiftSwapsRes?.data?.data?.content || [];

  const approveSwapMutation = useMutation({
    mutationFn: ({ requestId, version }: { requestId: string; version: number }) =>
      api.schedule.approveShiftSwapRequest(requestId, version),
    onSuccess: () => {
      toast.success(t('manager.schedule.shiftSwapsHook.approveSuccess'));
      queryClient.invalidateQueries({ queryKey: ['shiftSwaps'] });
    },
    onError: (err: any) => {
      const errorCode = err?.error?.code;
      const errorMsg = err?.error?.message || err?.message || err;
      if (errorCode && errorCode === 'CONFLICT_VERSION') {
        showConfirm(errorMsg, {
          type: 'warning',
          confirmText: t('manager.schedule.warningModal.refreshBtn', 'Tải lại'),
        }).then((isConfirmed) => {
          if (isConfirmed) {
            queryClient.invalidateQueries({ queryKey: ['shiftSwaps'] });
          }
        });
      } else {
        const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
        toast.error(idempotencyMsg || t('manager.schedule.shiftSwapsHook.operationError', { error: errorMsg }));
      }
    },
  });

  const rejectSwapMutation = useMutation({
    mutationFn: ({ requestId, version }: { requestId: string; version: number }) =>
      api.schedule.rejectShiftSwapRequest(requestId, version),
    onSuccess: () => {
      toast.success(t('manager.schedule.shiftSwapsHook.rejectSuccess'));
      queryClient.invalidateQueries({ queryKey: ['shiftSwaps'] });
    },
    onError: (err: any) => {
      const errorCode = err?.error?.code;
      const errorMsg = err?.error?.message || err?.message || err;
      if (errorCode && errorCode === 'CONFLICT_VERSION') {
        showConfirm(errorMsg, {
          type: 'warning',
          confirmText: t('manager.schedule.warningModal.refreshBtn', 'Tải lại'),
        }).then((isConfirmed) => {
          if (isConfirmed) {
            queryClient.invalidateQueries({ queryKey: ['shiftSwaps'] });
          }
        });
      } else {
        const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
        toast.error(idempotencyMsg || t('manager.schedule.shiftSwapsHook.operationError', { error: errorMsg }));
      }
    },
  });

  return {
    shiftSwaps,
    isSwapsLoading,
    approveSwap: approveSwapMutation.mutate,
    rejectSwap: rejectSwapMutation.mutate,
    approveSwapMutation,
    rejectSwapMutation,
  };
};

export default useShiftSwaps;
