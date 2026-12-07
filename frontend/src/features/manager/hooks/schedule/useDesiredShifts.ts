import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useStaffStore } from '@/store/useStaffStore';
import { resolveIdempotencyErrorMessage } from '@/utils/idempotency';

export const useDesiredShifts = (startStr: string, endStr: string, enabled: boolean) => {
  const branchId = useStaffStore().branchId;
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const { data: desiredShiftsRes, isLoading: isDesiredLoading } = useQuery({
    queryKey: ['desiredShifts', branchId, startStr, endStr],
    queryFn: () => api.schedule.getDesiredShiftRequestsByBranchId(branchId!, startStr, endStr),
    enabled: !!branchId && enabled,
  });
  const desiredShifts = desiredShiftsRes?.data?.data || [];

  const approveDesiredMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.approveDesiredShiftRequest(requestId),
    onSuccess: () => {
      toast.success(t('manager.schedule.desiredShiftsHook.approveSuccess'));
      queryClient.invalidateQueries({ queryKey: ['desiredShifts', branchId, startStr, endStr] });
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      toast.error(idempotencyMsg || t('manager.schedule.desiredShiftsHook.operationError', { error: err?.error?.message || err }));
    },
  });

  const rejectDesiredMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.rejectDesiredShiftRequest(requestId),
    onSuccess: () => {
      toast.success(t('manager.schedule.desiredShiftsHook.rejectSuccess'));
      queryClient.invalidateQueries({ queryKey: ['desiredShifts', branchId, startStr, endStr] });
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      toast.error(idempotencyMsg || t('manager.schedule.desiredShiftsHook.operationError', { error: err?.error?.message || err }));
    },
  });

  return {
    desiredShifts,
    isDesiredLoading,
    approveDesired: approveDesiredMutation.mutate,
    rejectDesired: rejectDesiredMutation.mutate,
    approveDesiredMutation,
    rejectDesiredMutation,
  };
};

export default useDesiredShifts;
