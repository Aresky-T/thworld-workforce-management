import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import toast from 'react-hot-toast';

export const useDesiredShifts = (startStr: string, endStr: string, enabled: boolean) => {
  const { activeBranchId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: desiredShiftsRes, isLoading: isDesiredLoading } = useQuery({
    queryKey: ['desiredShifts', activeBranchId, startStr, endStr],
    queryFn: () => api.schedule.getDesiredShiftRequestsByBranchId(activeBranchId!, startStr, endStr),
    enabled: !!activeBranchId && enabled,
  });
  const desiredShifts = desiredShiftsRes?.data?.data || [];

  const approveDesiredMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.approveDesiredShiftRequest(requestId),
    onSuccess: () => {
      toast.success('Đã duyệt yêu cầu ca đăng ký!');
      queryClient.invalidateQueries({ queryKey: ['desiredShifts'] });
    },
    onError: (err: any) => {
      toast.error(`Lỗi: ${err.message}`);
    },
  });

  const rejectDesiredMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.rejectDesiredShiftRequest(requestId),
    onSuccess: () => {
      toast.success('Đã từ chối yêu cầu ca đăng ký!');
      queryClient.invalidateQueries({ queryKey: ['desiredShifts'] });
    },
    onError: (err: any) => {
      toast.error(`Lỗi: ${err.message}`);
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
