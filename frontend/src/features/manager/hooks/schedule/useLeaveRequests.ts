import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useStaffStore } from '@/store/useStaffStore';
import { resolveIdempotencyErrorMessage } from '@/utils/idempotency';

export const useLeaveRequests = (startStr: string, endStr: string, enabled: boolean) => {
  const branchId = useStaffStore().branchId;
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const { data: leaveRequestsRes, isLoading: isLeaveLoading } = useQuery({
    queryKey: ['leaveRequests', branchId, startStr, endStr],
    queryFn: () => api.schedule.getLeaveRequestsByBranchId(branchId!, startStr, endStr),
    enabled: !!branchId && enabled,
  });
  const leaveRequests = leaveRequestsRes?.data?.data || [];

  const approveLeaveMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.approveLeaveRequest(requestId),
    onSuccess: () => {
      toast.success(t('manager.schedule.leaveRequestsHook.approveSuccess'));
      queryClient.invalidateQueries({ queryKey: ['leaveRequests', branchId, startStr, endStr] });
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      toast.error(idempotencyMsg || t('manager.schedule.leaveRequestsHook.operationError', { error: err?.error?.message || err }));
    },
  });

  const rejectLeaveMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.rejectLeaveRequest(requestId),
    onSuccess: () => {
      toast.success(t('manager.schedule.leaveRequestsHook.rejectSuccess'));
      queryClient.invalidateQueries({ queryKey: ['leaveRequests', branchId, startStr, endStr] });
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      toast.error(idempotencyMsg || t('manager.schedule.leaveRequestsHook.operationError', { error: err?.error?.message || err }));
    },
  });

  return {
    leaveRequests,
    isLeaveLoading,
    approveLeave: approveLeaveMutation.mutate,
    rejectLeave: rejectLeaveMutation.mutate,
    approveLeaveMutation,
    rejectLeaveMutation,
  };
};

export default useLeaveRequests;
