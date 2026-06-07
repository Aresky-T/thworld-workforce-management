import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import type { LocalAssignment } from '../../types/schedule.types';

export const useEditSchedule = (
  dbAssignments: LocalAssignment[],
  currentScheduleId: string | null
) => {
  const queryClient = useQueryClient();
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [draftAssignments, setDraftAssignments] = useState<LocalAssignment[]>([]);

  // Mutation to save edited schedule assignments to database
  const saveEditMutation = useMutation({
    mutationFn: (payload: { scheduleId: string; assignments: any[] }) =>
      api.schedule.updateScheduleById(payload.scheduleId, { assignments: payload.assignments }),
    onSuccess: () => {
      toast.success('Cập nhật lịch làm việc thành công!');
      setIsEditMode(false);
      setDraftAssignments([]);
      queryClient.invalidateQueries({ queryKey: ['branchSchedule'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Lỗi khi lưu chỉnh sửa';
      toast.error(`Không thể cập nhật lịch làm việc: ${errorMsg}`);
    },
  });

  const handleStartEdit = () => {
    if (!currentScheduleId) {
      toast.error('Chưa tải lịch làm việc để chỉnh sửa.');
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
    toast.success('Bắt đầu chế độ chỉnh sửa');
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setDraftAssignments([]);
    toast.success('Đã hủy chỉnh sửa. Khôi phục các thay đổi.');
  };

  const handleSaveEdit = () => {
    if (!currentScheduleId) {
      toast.error('Không tìm thấy ID lịch làm việc hoạt động.');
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
      scheduleId: currentScheduleId,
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
