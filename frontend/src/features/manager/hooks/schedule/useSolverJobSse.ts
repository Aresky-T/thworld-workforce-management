import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { showConfirm } from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import events, { SCHEDULE_EVENTS } from '@/events';
import type { WeekNavigation, SolverJobState, ScoreAnalysis, SchedulePlan } from '../../types/schedule.types';
import { useStaffStore } from '@/store/useStaffStore';
import { resolveIdempotencyErrorMessage } from '@/utils/idempotency';

const useSolverJobSse = (
    week: WeekNavigation,
    currentScheduleId: string | null
): SolverJobState => {
    const queryClient = useQueryClient();
    const { t } = useTranslation();
    const { branchId } = useStaffStore();
    const [activeJobData, setActiveJobData] = useState<SchedulePlan | null>(null);
    const [currentJobId, setCurrentJobId] = useState<string | null>(null);
    const [analysisData, setAnalysisData] = useState<ScoreAnalysis | null>(null);
    const [isAnalysisVisible, setIsAnalysisVisible] = useState(false);

    // const activeJobData = jobRes?.data?.data || null;
    const isSolving = activeJobData?.solverStatus === 'SOLVING_ACTIVE';

    // Listen to SSE solver events
    useEffect(() => {
        if (!currentJobId) return;

        const handleNewBestSolution = (schedulePlan: any) => {
            if (schedulePlan) {
                setActiveJobData(schedulePlan);
            }
        };

        const handleSolverCompleted = (schedulePlan: any) => {
            if (schedulePlan) {
                setActiveJobData(schedulePlan);
            }
            toast.success(t('manager.schedule.solverJob.completed'));
        };

        const handleSolverError = () => {
            toast.error(t('manager.schedule.solverJob.error'));
        };

        events.on(SCHEDULE_EVENTS.SOLVER_NEW_BEST_SOLUTION, handleNewBestSolution);
        events.on(SCHEDULE_EVENTS.SOLVER_COMPLETED, handleSolverCompleted);
        events.on(SCHEDULE_EVENTS.SOLVER_ERROR, handleSolverError);

        return () => {
            events.off(SCHEDULE_EVENTS.SOLVER_NEW_BEST_SOLUTION, handleNewBestSolution);
            events.off(SCHEDULE_EVENTS.SOLVER_COMPLETED, handleSolverCompleted);
            events.off(SCHEDULE_EVENTS.SOLVER_ERROR, handleSolverError);
        };
    }, [currentJobId, queryClient, t]);

    // Mutations
    const startSolverMutation = useMutation({
        mutationFn: (data: any) => api.schedule.createScheduleJob(data),
        onSuccess: (res) => {
            const solverData = res.data.data;
            const scheduleId = solverData?.scheduleId || solverData?.scheduleId;
            if (scheduleId) {
                setCurrentJobId(scheduleId);
                toast.success(t('manager.schedule.solverJob.startSuccess'));
            } else {
                toast.error(t('manager.schedule.solverJob.startJobIdNotFound'));
            }
            setAnalysisData(null);
            setIsAnalysisVisible(false);
        },
        onError: (err: any) => {
            const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
            const errorMsg = idempotencyMsg || err?.error?.message || err.message || t('manager.schedule.processBar.failed');
            toast.error(t('manager.schedule.solverJob.startError', { errorMsg }));
        },
    });

    const stopSolverMutation = useMutation({
        mutationFn: (jobId: string) => api.schedule.stopScheduleJob(jobId),
        onSuccess: () => {
            toast.success(t('manager.schedule.solverJob.stopSuccess'));
            queryClient.invalidateQueries({ queryKey: ['solverJob'] });
        },
        onError: (err: any) => {
            toast.error(`${t('common.operationFailed')}: ${err?.error?.message || err.message}`);
        },
    });

    const deleteSolverMutation = useMutation({
        mutationFn: (jobId: string) => api.schedule.deleteScheduleJob(jobId),
        onSuccess: () => {
            setCurrentJobId(null);
            setAnalysisData(null);
            setIsAnalysisVisible(false);

            toast.success(t('manager.schedule.solverJob.deleteSuccess'));
        },
        onError: (err: any) => {
            toast.error(`${t('common.operationFailed')}: ${err?.error?.message || err.message}`);
        }
    })

    const saveScheduleMutation = useMutation({
        mutationFn: (jobId: string) => api.schedule.saveScheduleJob(jobId),
        onSuccess: () => {
            toast.success(t('manager.schedule.solverJob.saveSuccess'));
            setCurrentJobId(null);
            setAnalysisData(null);
            setIsAnalysisVisible(false);
            queryClient.invalidateQueries({ queryKey: ['branchSchedule'] });
        },
        onError: (err: any) => {
            const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
            const errorMsg = idempotencyMsg || err?.error?.message || err.message;
            toast.error(t('manager.schedule.solverJob.saveError', { errorMsg }));
        },
    });

    const publishScheduleMutation = useMutation({
        mutationFn: (scheduleId: string) => api.schedule.publishScheduleById(scheduleId),
        onSuccess: () => {
            toast.success(t('manager.schedule.solverJob.publishSuccess'));
            queryClient.invalidateQueries({ queryKey: ['branchSchedule'] });
        },
        onError: (err: any) => {
            const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
            const errorMsg = idempotencyMsg || err?.error?.message || err.message;
            toast.error(t('manager.schedule.solverJob.publishError', { errorMsg }));
        },
    });

    const analyzeMutation = useMutation({
        mutationFn: (jobId: string) => api.schedule.analyzeScheduleJob(jobId),
        onSuccess: (res) => {
            setAnalysisData(res.data.data || null);
        },
        onError: (err: any) => {
            const errorMsg = err?.error?.message || err.message;
            toast.error(t('manager.schedule.solverJob.analyzeError', { errorMsg }));
        },
    });

    const deleteScheduleMutation = useMutation({
        mutationFn: (scheduleId: string) => api.schedule.deleteScheduleById(scheduleId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['branchSchedule'] });
            toast.success(t('manager.schedule.actionBar.deleteSuccess'))
        },
        onError: (err: any) => {
            toast.error(`${t('manager.schedule.actionBar.deleteError')}: ${err?.error?.message || err?.message}`)
        }
    })

    // Event handlers
    const handleStartSolver = (scheduleName: string) => {
        if (!branchId) return;
        startSolverMutation.mutate({
            branchId: branchId,
            scheduleName,
            weekStart: week.startStr,
            weekEnd: week.endStr,
        });
    };

    const handleStopSolver = async () => {
        if (!currentJobId) return;
        const confirm = await showConfirm(t('manager.schedule.solverJob.stopConfirm.text'), {
            title: t('manager.schedule.solverJob.stopConfirm.title'),
            confirmText: t('manager.schedule.solverJob.stopConfirm.confirmText'),
            cancelText: t('manager.schedule.solverJob.stopConfirm.cancelText'),
            type: 'warning',
        });
        if (confirm) {
            await stopSolverMutation.mutateAsync(currentJobId);
        }
    };

    const handleDeleteSolver = async () => {
        if (!currentJobId) return;
        const confirm = await showConfirm(t('manager.schedule.solverJob.deleteConfirm.text'), {
            title: t('manager.schedule.solverJob.deleteConfirm.title'),
            confirmText: t('manager.schedule.solverJob.deleteConfirm.confirmText'),
            cancelText: t('manager.schedule.solverJob.deleteConfirm.cancelText'),
            type: 'warning',
        });
        if (confirm) {
            await deleteSolverMutation.mutateAsync(currentJobId);
        }
    }

    const handleSaveSchedule = () => {
        if (!currentJobId) return;
        saveScheduleMutation.mutate(currentJobId);
    };

    const handlePublishSchedule = async () => {
        const pubId = currentScheduleId;
        if (!pubId) return;
        const confirm = await showConfirm(
            t('manager.schedule.solverJob.publishConfirm.text'),
            {
                title: t('manager.schedule.solverJob.publishConfirm.title'),
                confirmText: t('manager.schedule.solverJob.publishConfirm.confirmText'),
                cancelText: t('manager.schedule.solverJob.publishConfirm.cancelText'),
                type: 'info',
            }
        );
        if (confirm) {
            await publishScheduleMutation.mutateAsync(pubId);
        }
    };

    const handleDeleteSchedule = async (onSuccess?: () => void) => {
        const deleteId = currentScheduleId;
        if (!deleteId) return;
        const confirm = await showConfirm(
            t('manager.schedule.solverJob.deleteScheduleConfirm.text'),
            {
                title: t('manager.schedule.solverJob.deleteScheduleConfirm.title'),
                confirmText: t('manager.schedule.solverJob.deleteScheduleConfirm.confirmText'),
                cancelText: t('manager.schedule.solverJob.deleteScheduleConfirm.cancelText'),
                type: 'danger',
            }
        );
        if (confirm) {
            await deleteScheduleMutation.mutateAsync(deleteId, {
                onSuccess: () => {
                    onSuccess?.();
                }
            });
        }
    }

    const handleAnalyze = () => {
        const jobId = currentJobId || (currentScheduleId ? String(currentScheduleId) : null);
        if (!jobId) {
            toast.error(t('manager.schedule.solverJob.analyzeNotFound'));
            return;
        }
        if (isAnalysisVisible) {
            setIsAnalysisVisible(false);
            return;
        }
        analyzeMutation.mutate(jobId, {
            onSuccess: (res) => {
                setAnalysisData(res.data.data || null);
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
        startSolverMutation,
        stopSolverMutation,
        deleteSolverMutation,
        saveScheduleMutation,
        publishScheduleMutation,
        analyzeMutation,
        deleteScheduleMutation,
        setIsAnalysisVisible,
        handleStartSolver,
        handleStopSolver,
        handleDeleteSolver,
        handleAnalyze,
        handleClearJob,
        handleSaveSchedule,
        handlePublishSchedule,
        handleDeleteSchedule,
    };
};

export default useSolverJobSse;
