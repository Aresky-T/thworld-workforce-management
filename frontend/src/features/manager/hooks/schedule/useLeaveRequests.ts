import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import toast from 'react-hot-toast';

export const useLeaveRequests = (startStr: string, endStr: string, enabled: boolean) => {
  const { activeBranchId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: leaveRequestsRes, isLoading: isLeaveLoading } = useQuery({
    queryKey: ['leaveRequests', activeBranchId, startStr, endStr],
    queryFn: () => api.schedule.getLeaveRequestsByBranchId(activeBranchId!, startStr, endStr),
    enabled: !!activeBranchId && enabled,
  });
  const leaveRequests = leaveRequestsRes?.data?.data || [];

  const approveLeaveMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.approveLeaveRequest(requestId),
    onSuccess: () => {
      toast.success('Đã duyệt đơn nghỉ phép!');
      queryClient.invalidateQueries({ queryKey: ['leaveRequests'] });
    },
    onError: (err: any) => {
      toast.error(`Lỗi: ${err.message}`);
    },
  });

  const rejectLeaveMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.rejectLeaveRequest(requestId),
    onSuccess: () => {
      toast.success('Đã từ chối đơn nghỉ phép!');
      queryClient.invalidateQueries({ queryKey: ['leaveRequests'] });
    },
    onError: (err: any) => {
      toast.error(`Lỗi: ${err.message}`);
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
