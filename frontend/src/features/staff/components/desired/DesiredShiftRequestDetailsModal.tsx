import React, { useMemo } from 'react';
import toast from 'react-hot-toast';
import apis, { resolveIdempotencyErrorMessage } from '@/apis';
import Modal from '@/components/common/Modal';
import type { ShiftResponse } from '@/types/common.types';
import type { DesiredShiftCreateForm, DesiredShiftResponse } from '@/types/schedule.types';
import { formatDateVi, getApproveStatusLabelAndClass } from '@/utils/dateHelper';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import { CommonForm, type FormFieldConfig } from '@/components/common/CommonForm';
import { formatDate } from 'date-fns';

interface DesiredFormState {
  workDate: string;
  shiftId: string;
  reason: string;
}

const DesiredShiftRequestDetailsModal: React.FC<{
  isOpen: boolean;
  request: DesiredShiftResponse | null;
  shifts: ShiftResponse[];
  onClose: () => void;
}> = ({ isOpen, request, shifts, onClose }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const initialFormValues = useMemo<DesiredFormState>(
    () => ({
      workDate: request?.workDate || '',
      shiftId: request?.shiftId || '',
      reason: request?.reason || '',
    }),
    [request]
  );

  const form = useForm<DesiredFormState>({
    initialValues: initialFormValues,
    onSubmit: ({ shiftId, workDate, reason }) => {
      const selectedShift = shifts.find((s: any) => s.id === shiftId || s.code === shiftId);

      if (!workDate || !selectedShift) {
        toast.error(t('staff.desired.validationError'));
        return;
      }

      createMutation.mutate({
        workDate,
        shiftCode: selectedShift.code || '',
        reason,
      });
    },
  });

  const formGuard = useFormModalGuard<DesiredFormState>({
    guardId: 'desired-shift-request-modal-guard',
    form,
    onClose,
  });

  const fields = useMemo<FormFieldConfig<DesiredFormState>[]>(
    () => [
      {
        type: 'date',
        name: 'workDate',
        label: t('staff.desired.labelWorkDate'),
        min: formatDate(new Date(), 'yyyy-MM-dd'),
        required: true,
      },
      {
        type: 'select',
        name: 'shiftId',
        label: t('staff.desired.labelShift'),
        options: [
          { value: '', label: t('staff.desired.placeholderShift') },
          ...shifts.map((shift) => ({
            value: shift.id,
            label: `${shift.name} (${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)})`,
          })),
        ],
        required: true,
      },
      {
        type: 'textarea',
        name: 'reason',
        label: t('staff.desired.labelReason'),
        placeholder: t('staff.desired.placeholderReason'),
        rows: 4,
      },
    ],
    [t, shifts]
  );

  const getShiftName = (req: any) => {
    const shift = shifts.find((s: any) => s.id === req.shiftId || s.code === req.shiftCode);
    return shift && shift.startTime && shift.endTime ? `${shift.name}` : req.shiftCode || 'Chưa rõ';
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: DesiredShiftCreateForm) =>
      apis.schedule.createDesiredShiftRequest(payload),
    onSuccess: () => {
      toast.success(t('staff.desired.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['staffDesiredPaginated'] });
      queryClient.invalidateQueries({ queryKey: ['staffDesired'] }); // dashboard query
      form.reset();
      onClose();
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      const errorMsg = idempotencyMsg || err?.error?.message || t('staff.desired.createError');
      toast.error(errorMsg);
    },
  });

  return (
    <Modal
      isOpen={isOpen}
      title={
        request == null ? t('staff.desired.modalCreateTitle') : t('staff.desired.modalDetailTitle')
      }
      closeOnOverlayClick={!!request}
      submitText={
        createMutation.isPending ? t('staff.desired.btnSubmitting') : t('staff.desired.btnSubmit')
      }
      readOnly={!!request}
      isSubmitDisabled={createMutation.isPending}
      isSubmitLoading={createMutation.isPending}
      {...formGuard}
    >
      {request ? (
        <div className="mt-3">
          {/* <div className="d-flex justify-content-between py-2 border-bottom">
                        <span className="text-muted">{t('staff.desired.detailCode')}</span>
                        <span className="fw-bold">#{request.id}</span>
                      </div> */}
          <div className="d-flex justify-content-between py-2 border-bottom">
            <span className="text-muted">{t('staff.desired.detailWorkDate')}</span>
            <span className="fw-bold">{formatDateVi(request.workDate || '')}</span>
          </div>
          <div className="d-flex justify-content-between py-2 border-bottom">
            <span className="text-muted">{t('staff.desired.detailShift')}</span>
            <span className="fw-bold">{getShiftName(request)}</span>
          </div>
          <div className="py-2 border-bottom">
            <span className="text-muted d-block mb-1">{t('staff.desired.detailReason')}</span>
            <p
              className="mb-0 fw-semibold"
              style={{
                background: 'rgba(255,255,255,0.02)',
                padding: '8px',
                borderRadius: '6px',
              }}
            >
              {request.reason || t('staff.desired.reasonEmpty')}
            </p>
          </div>
          <div className="d-flex justify-content-between py-2 border-bottom">
            <span className="text-muted">{t('staff.desired.detailStatus')}</span>
            <span>
              <span
                className={`badge ${getApproveStatusLabelAndClass(request.approveStatus || '').badgeClass}`}
              >
                {getApproveStatusLabelAndClass(request.approveStatus || '').text}
              </span>
            </span>
          </div>
        </div>
      ) : (
        <CommonForm<DesiredFormState> id="desired-shift-form-modal" form={form} fields={fields} />
      )}
    </Modal>
  );
};

export default DesiredShiftRequestDetailsModal;
