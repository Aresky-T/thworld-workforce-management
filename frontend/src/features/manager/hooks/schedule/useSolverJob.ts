import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import toast from 'react-hot-toast';
import { showConfirm } from '@/components/common/ConfirmModal';
import type { WeekNavigation, SolverJobState } from '../../types/schedule.types';

export const useSolverJob = (
  week: WeekNavigation,
  currentScheduleId: string | null
): SolverJobState => {
  const { activeBranchId } = useAuthStore();
  const queryClient = useQueryClient();
  const wasSolving = useRef(false);

  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [isAnalysisVisible, setIsAnalysisVisible] = useState(false);

  // Query: Fetch Solver Job Status if one is running
  const { data: jobRes } = useQuery({
    queryKey: ['solverJob', currentJobId],
    queryFn: () => api.schedule.getScheduleJobById(currentJobId!),
    enabled: !!currentJobId,
    refetchInterval: (query) => {
      const plan = query.state.data?.data?.data;
      return plan?.solverStatus === 'SOLVING_ACTIVE' ? 3000 : false;
    },
  });

  const activeJobData = jobRes?.data?.data || null;
  const isSolving = activeJobData?.solverStatus === 'SOLVING_ACTIVE';

  // Automatically refresh local DB schedule state when solver finishes solving
  useEffect(() => {
    if (isSolving) {
      wasSolving.current = true;
    } else if (wasSolving.current && activeJobData && activeJobData.solverStatus !== 'SOLVING_ACTIVE') {
      wasSolving.current = false;
      toast.success('Tối ưu hóa lập lịch hoàn tất!');
      queryClient.invalidateQueries({ queryKey: ['branchSchedule'] });
    }
  }, [isSolving, activeJobData?.solverStatus, queryClient]);

  // Mutations
  const startSolverMutation = useMutation({
    mutationFn: (data: any) => api.schedule.createScheduleJob(data),
    onSuccess: (res: any) => {
      const responseData = res?.data;
      const scheduleId = responseData?.data?.scheduleId || responseData?.scheduleId;
      if (scheduleId) {
        setCurrentJobId(scheduleId);
        toast.success('Đã kích hoạt Solver tối ưu hóa lịch làm việc!');
      } else {
        toast.error('Không tìm thấy ID phiên làm việc tối ưu hóa.');
      }
      setAnalysisData(null);
      setIsAnalysisVisible(false);
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Lập lịch thất bại';
      toast.error(`Không thể kích hoạt Solver: ${errorMsg}`);
    },
  });

  const stopSolverMutation = useMutation({
    mutationFn: (jobId: string) => api.schedule.stopScheduleJob(jobId),
    onSuccess: () => {
      toast.success('Đã dừng tối ưu sớm. Bạn có thể xem và lưu lịch trực tạm thời.');
      queryClient.invalidateQueries({ queryKey: ['solverJob'] });
    },
    onError: (err: any) => {
      toast.error(`Thao tác thất bại: ${err.message}`);
    },
  });

  const saveScheduleMutation = useMutation({
    mutationFn: (jobId: string) => api.schedule.saveScheduleJob(jobId),
    onSuccess: () => {
      toast.success('Đã lưu lịch trực của chi nhánh vào CSDL thành công!');
      setCurrentJobId(null);
      setAnalysisData(null);
      setIsAnalysisVisible(false);
      queryClient.invalidateQueries({ queryKey: ['branchSchedule'] });
    },
    onError: (err: any) => {
      toast.error(`Lỗi khi lưu lịch trực: ${err.message}`);
    },
  });

  const publishScheduleMutation = useMutation({
    mutationFn: (scheduleId: string) => api.schedule.publishScheduleById(scheduleId),
    onSuccess: () => {
      toast.success('Đã phát hành lịch trực tuần này cho nhân viên chi nhánh!');
      queryClient.invalidateQueries({ queryKey: ['branchSchedule'] });
    },
    onError: (err: any) => {
      toast.error(`Lỗi phát hành lịch trực: ${err.message}`);
    },
  });

  const analyzeMutation = useMutation({
    mutationFn: (jobId: string) => api.schedule.analyzeScheduleJob(jobId),
    onSuccess: (res: any) => {
      const data = res?.data?.data || res?.data || res;
      setAnalysisData(data);
    },
    onError: (err: any) => {
      toast.error(`Không thể phân tích: ${err.message}`);
    },
  });

  // Event handlers
  const handleStartSolver = (scheduleName: string) => {
    if (!activeBranchId) return;
    startSolverMutation.mutate({
      branchId: activeBranchId,
      scheduleName,
      weekStart: week.startStr,
      weekEnd: week.endStr,
    });
  };

  const handleStopSolver = async () => {
    if (!currentJobId) return;
    const confirm = await showConfirm('Bạn có chắc muốn dừng tối ưu hóa Solver sớm?', {
      title: 'Dừng Solver',
      confirmText: 'Dừng Solver',
      cancelText: 'Quay lại',
      type: 'warning',
    });
    if (confirm) {
      await stopSolverMutation.mutateAsync(currentJobId);
    }
  };

  const handleSaveSchedule = () => {
    if (!currentJobId) return;
    saveScheduleMutation.mutate(currentJobId);
  };

  const handlePublishSchedule = async () => {
    const pubId = currentScheduleId;
    if (!pubId) return;
    const confirm = await showConfirm(
      'Bạn có chắc muốn phát hành lịch trực tuần này? Tất cả nhân viên sẽ nhận được thông báo.',
      {
        title: 'Phát hành lịch trực',
        confirmText: 'Phát hành',
        cancelText: 'Quay lại',
        type: 'info',
      }
    );
    if (confirm) {
      await publishScheduleMutation.mutateAsync(pubId);
    }
  };

  const handleAnalyze = () => {
    const jobId = currentJobId || (currentScheduleId ? String(currentScheduleId) : null);
    if (!jobId) {
      toast.error('Không tìm thấy lịch trực hoặc công việc tối ưu để phân tích');
      return;
    }
    if (isAnalysisVisible) {
      setIsAnalysisVisible(false);
      return;
    }
    analyzeMutation.mutate(jobId, {
      onSuccess: (res: any) => {
        const data = res?.data || res;
        setAnalysisData(data);
        setIsAnalysisVisible(true);
      },
    });
  };

  const handleClearJob = () => {
    setCurrentJobId(null);
    setAnalysisData(null);
    setIsAnalysisVisible(false);
    queryClient.invalidateQueries({ queryKey: ['branchSchedule'] });
  };

  return {
    currentJobId,
    activeJobData,
    isSolving,
    analysisData,
    isAnalysisVisible,
    setIsAnalysisVisible,
    handleStartSolver,
    handleStopSolver,
    handleSaveSchedule,
    handlePublishSchedule,
    handleAnalyze,
    handleClearJob,
    startSolverMutation,
    stopSolverMutation,
    saveScheduleMutation,
    publishScheduleMutation,
    analyzeMutation,
  };
};

export default useSolverJob;
