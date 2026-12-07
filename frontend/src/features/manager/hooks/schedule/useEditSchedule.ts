import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import apis from '@/apis';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import type { LocalAssignment, ScheduleDataState } from '../../types/schedule.types';
import showConfirm from '@/components/common/ConfirmModal';

export const useEditSchedule = (
  schedule: ScheduleDataState,
) => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [draftAssignments, setDraftAssignments] = useState<LocalAssignment[]>([]);

  const { scheduleId, scheduleVersion, dbAssignments, refreshSchedule } = schedule;

  // Mutation to save edited schedule assignments to database
  const saveEditMutation = useMutation({
    mutationFn: (payload: { scheduleId: string; version: number; assignments: any[] }) =>
      apis.schedule.updateScheduleById(payload.scheduleId, { version: payload.version, assignments: payload.assignments }),
    onSuccess: () => {
      toast.success(t('manager.schedule.editScheduleHook.saveSuccess'));
      setIsEditMode(false);
      setDraftAssignments([]);
      queryClient.invalidateQueries({ queryKey: ['branchSchedule'] });
    },
    onError: (err: any) => {
      const errorCode = err?.error?.code;
      const errorMsg = err?.error?.message || err || t('manager.schedule.editScheduleHook.saveErrorDefault');
      if (errorCode && errorCode === "CONFLICT_VERSION") {
        showConfirm(errorMsg, { type: 'warning', confirmText: t("manager.schedule.warningModal.refreshBtn") })
          .then((isConfirmed) => isConfirmed && refreshSchedule({ onSuccess: () => setIsEditMode(false) }))
      } else {
        toast.error(t('manager.schedule.editScheduleHook.saveError', { errorMsg }));
      }
    },
  });

  const handleStartEdit = () => {
    if (!scheduleId) {
      toast.error(t('manager.schedule.editScheduleHook.noScheduleLoaded'));
      return;
    }

    // Map database assignments to draft assignments with client-side unique ID
    const initialDrafts = dbAssignments.map((a, index) => ({
      ...a,
      clientUniqueId: a.id || `db_${index}_${Date.now()}_${Math.random()}`,
      isNew: false,
      isModified: false,
    }));

    setDraftAssignments(initialDrafts);
    setIsEditMode(true);
    toast.success(t('manager.schedule.editScheduleHook.startEdit'));
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setDraftAssignments([]);
    toast.success(t('manager.schedule.editScheduleHook.cancelEdit'));
  };

  const handleSaveEdit = () => {
    if (!scheduleId) {
      toast.error(t('manager.schedule.editScheduleHook.noScheduleId'));
      return;
    }

    if (!scheduleVersion) {
      toast.error(t('manager.schedule.editScheduleHook.noScheduleId'));
      return;
    }

    // Map draft assignments to API update format
    const payloadAssignments = draftAssignments.map((a) => ({
      id: a.id && !a.id.startsWith('draft_') ? a.id : undefined, // omit draft ids
      workDate: a.workDate,
      staffId: String(a.staff?.id || a.staffId || ''),
      shiftId: String(a.shift?.id || a.shiftId || ''),
      zoneId: a.zone?.id || a.zoneId ? String(a.zone?.id || a.zoneId) : undefined, // omit if null
      notes: a.notes || '',
    }));

    saveEditMutation.mutate({
      scheduleId: scheduleId,
      version: scheduleVersion,
      assignments: payloadAssignments,
    });
  };

  const handleAddAssignment = (newAssign: LocalAssignment) => {
    const clientUniqueId = `draft_${Date.now()}_${Math.random()}`;
    const draftItem: LocalAssignment = {
      ...newAssign,
      clientUniqueId,
      isNew: true,
    };
    setDraftAssignments((prev) => [...prev, draftItem]);
  };

  const handleUpdateAssignment = (updatedAssign: LocalAssignment) => {
    setDraftAssignments((prev) =>
      prev.map((a) => {
        // Match by clientUniqueId or fallback to ID
        const matchUnique = a.clientUniqueId && updatedAssign.clientUniqueId && a.clientUniqueId === updatedAssign.clientUniqueId;
        const matchId = a.id && updatedAssign.id && a.id === updatedAssign.id;
        if (matchUnique || matchId) {
          return {
            ...a,
            ...updatedAssign,
            isModified: true,
          };
        }
        return a;
      })
    );
  };

  const handleDeleteAssignment = (assignToDelete: LocalAssignment) => {
    setDraftAssignments((prev) =>
      prev.filter((a) => {
        const matchUnique = a.clientUniqueId && assignToDelete.clientUniqueId && a.clientUniqueId === assignToDelete.clientUniqueId;
        const matchId = a.id && assignToDelete.id && a.id === assignToDelete.id;
        return !(matchUnique || matchId);
      })
    );
  };

  return {
    isEditMode,
    draftAssignments,
    handleStartEdit,
    handleCancelEdit,
    handleSaveEdit,
    handleAddAssignment,
    handleUpdateAssignment,
    handleDeleteAssignment,
    isSaving: saveEditMutation.isPending,
  };
};

export default useEditSchedule;
