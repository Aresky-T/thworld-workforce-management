import apis from '@/apis';
import type { ShiftSwapCreateForm, WeekNavigation } from '@/features/manager/types/schedule.types';
import { useStaffStore } from '@/store/useStaffStore';
import { formatDate, formatYMD } from '@/utils/dateHelper';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { resolveIdempotencyErrorMessage } from '@/utils/idempotency';
import Modal from '@/components/common/Modal';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import { CommonForm, type FormFieldConfig } from '@/components/common/CommonForm';

interface ShiftSwapFormState {
  swapType: 'SWAP' | 'GIVE';
  requesterAssignmentId: string;
  desiredWorkDate: string;
  desiredShiftId: string;
  reason?: string;
}

const RequestCreateFormModal: React.FC<{
  week: WeekNavigation;
  open: boolean;
  onClose: () => void;
}> = ({ week, open, onClose }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { id: staffId, branchId } = useStaffStore();

  // 1. Fetch Master shifts for dropdown/rendering mapping
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', branchId],
    queryFn: () =>
      apis.common.getAllShiftsWithFilter(
        { branchId: branchId, status: 'A' },
        { page: 0, size: 100 }
      ),
    enabled: !!branchId,
  });
  const shiftsCache = useMemo(() => shiftsRes?.data?.data?.content || [], [shiftsRes]);

  // Helper mapping: shiftId/code -> shift details
  const getShiftDetails = useCallback(
    (shiftId: any) => {
      return shiftsCache.find((s: any) => s.id === shiftId || s.code === shiftId);
    },
    [shiftsCache]
  );

  // 2. Fetch Master zones for rendering mapping
  const { data: zonesRes } = useQuery({
    queryKey: ['zones', branchId],
    queryFn: () =>
      apis.common.getAllZonesWithFilter({ branchId: branchId }, { page: 0, size: 100 }),
    enabled: !!branchId,
  });
  const zonesCache = useMemo(() => zonesRes?.data?.data?.content || [], [zonesRes]);

  // Helper mapping: zoneId -> zone details
  const getZoneDetails = useCallback(
    (zoneId: any) => {
      return zonesCache.find((z: any) => z.id === zoneId);
    },
    [zonesCache]
  );

  // 3. Fetch future staff schedule for requested shift dropdown
  // Limit to shifts starting today up to the end of the selected week
  const today = new Date();
  const scheduleStartStr = formatYMD(today);
  const { data: myScheduleRes } = useQuery({
    queryKey: ['myScheduleForSwap', staffId, scheduleStartStr, week.endStr],
    queryFn: () => apis.schedule.getStaffSchedule(staffId || '', scheduleStartStr, week.endStr),
    enabled: !!staffId && open,
  });
  const myAssignments = myScheduleRes?.data?.data?.assignments || [];

  // Filter future assignments
  const futureAssignments = myAssignments.filter((assign: any) => {
    const shiftStartTime = getShiftDetails(assign.shiftId)?.startTime;
    if (!shiftStartTime) return false;
    const shiftStart = new Date(`${assign.workDate}T${shiftStartTime}`);
    return shiftStart >= week.weekStart && shiftStart > today;
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: ShiftSwapCreateForm) => apis.schedule.createShiftSwapRequest(payload),
    onSuccess: () => {
      toast.success(t('staff.swap.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['availableShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['myShiftSwaps'] });
      queryClient.invalidateQueries({ queryKey: ['staffSchedule'] });
      onClose();
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      const errorMsg = idempotencyMsg || err?.error?.message || err?.message || 'Error';
      toast.error(`${t('staff.swap.createFail')}: ${errorMsg}`);
    },
  });

  // Form states
  const form = useForm<ShiftSwapFormState>({
    initialValues: {
      swapType: 'SWAP',
      requesterAssignmentId: '',
      desiredWorkDate: '',
      desiredShiftId: '',
      reason: '',
    },
    onSubmit: ({ requesterAssignmentId, swapType, reason, desiredShiftId, desiredWorkDate }) => {
      if (!requesterAssignmentId) {
        toast.error(t('staff.swap.validationSelectShift'));
        return;
      }

      const payload: any = {
        requesterAssignmentId,
        swapType,
        reason: reason || undefined,
        startDate: week.startStr,
        endDate: week.endStr,
      };

      if (swapType === 'SWAP') {
        if (!desiredWorkDate || !desiredShiftId) {
          toast.error(t('staff.swap.validationFillSwap'));
          return;
        }
        payload.desiredWorkDate = desiredWorkDate;
        payload.desiredShiftId = desiredShiftId;
      }

      createMutation.mutate(payload);
    },
  });

  const formGuard = useFormModalGuard<ShiftSwapFormState>({
    guardId: 'shift-swap-form-modal-guard',
    form,
    onClose,
  });

  const fields = useMemo<FormFieldConfig<ShiftSwapFormState>[]>(
    () => [
      {
        type: 'select',
        name: 'swapType',
        label: t('staff.swap.labelType'),
        options: [
          { value: 'SWAP', label: t('staff.swap.typeSwap') },
          { value: 'GIVE', label: t('staff.swap.typeGive') },
        ],
        required: true,
      },
      {
        type: 'select',
        name: 'requesterAssignmentId',
        label: t('staff.swap.labelMyShift'),
        placeholder: futureAssignments.length
          ? t('staff.swap.placeholderMyShift')
          : t('staff.swap.noFutureShifts'),
        options: [
          ...futureAssignments.map((assign: any) => {
            const sh = getShiftDetails(assign.shiftId);
            const zo = getZoneDetails(assign.zoneId);
            const zoneName = zo ? zo.name : 'Chung';
            return {
              value: assign.id,
              label: `${formatDate(assign.workDate)}: ${sh?.name} [${zoneName}]`,
            };
          }),
        ],
        required: true,
      },
      {
        type: 'date',
        name: 'desiredWorkDate',
        label: t('staff.swap.labelDesiredDate'),
        required: ({ swapType }) => swapType === 'SWAP',
        hidden: ({ swapType }) => swapType !== 'SWAP',
      },
      {
        type: 'select',
        name: 'desiredShiftId',
        label: t('staff.swap.labelDesiredShift'),
        options: [
          ...shiftsCache.map((shift) => ({
            value: shift.id,
            label: `${shift.name} (${shift.startTime ? shift.startTime.slice(0, 5) : 'N/A'} - ${shift.endTime ? shift.endTime.slice(0, 5) : 'N/A'})`,
          })),
        ],
        required: ({ swapType }) => swapType === 'SWAP',
        hidden: ({ swapType }) => swapType !== 'SWAP',
      },
      {
        type: 'textarea',
        name: 'reason',
        label: t('staff.swap.labelReason'),
        placeholder: t('staff.swap.placeholderReason'),
        rows: 3,
      },
    ],
    [t, futureAssignments, getShiftDetails, getZoneDetails, shiftsCache]
  );

  return (
    <Modal
      isOpen={open}
      title={t('staff.swap.modalCreateTitle')}
      closeOnOverlayClick={false}
      submitText={createMutation.isPending ? t('common.processing') : t('staff.swap.btnSubmit')}
      isSubmitLoading={createMutation.isPending}
      isSubmitDisabled={createMutation.isPending}
      {...formGuard}
    >
      <CommonForm form={form} fields={fields} />
    </Modal>
  );
};

export default RequestCreateFormModal;
