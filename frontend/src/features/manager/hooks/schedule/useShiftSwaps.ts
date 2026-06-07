import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import toast from 'react-hot-toast';

export const useShiftSwaps = (
  startStr: string,
  endStr: string,
  status: string,
  enabled: boolean
) => {
  const { activeBranchId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: shiftSwapsRes, isLoading: isSwapsLoading } = useQuery({
    queryKey: ['shiftSwaps', activeBranchId, startStr, endStr, status],
    queryFn: () =>
      api.schedule.getBranchShiftSwapRequestsForManager(
        activeBranchId!,
        startStr,
        endStr,
        status
      ),
    enabled: !!activeBranchId && enabled,
  });
  const shiftSwaps = shiftSwapsRes?.data?.data?.content || [];

  const approveSwapMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.approveShiftSwapRequest(requestId),
    onSuccess: () => {
      toast.success('Đã duyệt yêu cầu đổi ca!');
      queryClient.invalidateQueries({ queryKey: ['shiftSwaps'] });
    },
    onError: (err: any) => {
      toast.error(`Lỗi: ${err.message}`);
    },
  });

  const rejectSwapMutation = useMutation({
    mutationFn: (requestId: string) => api.schedule.rejectShiftSwapRequest(requestId),
    onSuccess: () => {
      toast.success('Đã từ chối yêu cầu đổi ca!');
      queryClient.invalidateQueries({ queryKey: ['shiftSwaps'] });
    },
    onError: (err: any) => {
      toast.error(`Lỗi: ${err.message}`);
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
