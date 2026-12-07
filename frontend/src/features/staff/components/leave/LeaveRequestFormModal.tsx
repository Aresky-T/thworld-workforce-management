import apis from '@/apis';
import Modal from '@/components/common/Modal';
import type { ShiftResponse } from '@/types/common.types';
import type { LeaveKind, LeaveType } from '@/types/enumerate.types';
import type { LeaveRequestCreateForm, LeaveRequestResponse } from '@/types/schedule.types';
import {
  formatDateVi,
  getApproveStatusLabelAndClass,
  translateLeaveKind,
  translateLeaveType,
} from '@/utils/dateHelper';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useMemo } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { resolveIdempotencyErrorMessage } from '@/utils/idempotency';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import { CommonForm, type FormFieldConfig } from '@/components/common/CommonForm';
import { formatDate } from 'date-fns';

interface LeaveRequestForm {
  leaveKind: LeaveKind | '';
  leaveType: LeaveType | '';
  reason: string;
  startDate: string | null;
  endDate: string | null;
  shiftDate: string | null;
  shiftCode: string | null;
}

type LeaveRequestFormModalProps = {
  isOpen: boolean;
  request: LeaveRequestResponse | null;
  shifts: ShiftResponse[];
  onClose: () => void;
};

const LeaveRequestFormModal: React.FC<LeaveRequestFormModalProps> = ({
  isOpen,
  request,
  shifts,
  onClose,
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const readOnly: boolean = isOpen && request != null;
  const initialLeaveRequest = useMemo<LeaveRequestForm>(() => {
    const todayStr = formatDate(new Date(), 'yyyy-MM-dd');
    return {
      leaveKind: 'DAILY',
      leaveType: '',
      reason: '',
      startDate: todayStr,
      endDate: todayStr,
      shiftDate: todayStr,
      shiftCode: null,
    };
  }, []);

  const form = useForm<LeaveRequestForm>({
    initialValues: { ...initialLeaveRequest },
    onSubmit: (values) => {
      const { leaveType, leaveKind, reason, startDate, endDate, shiftDate, shiftCode } = values;
      const payload: any = {
        leaveType,
        leaveKind,
        reason,
      };

      if (leaveKind === 'DAILY') {
        if (!startDate || !endDate) {
          toast.error(t('staff.leave.validationDaily'));
          return;
        }
        payload.startDate = startDate;
        payload.endDate = endDate;
      } else {
        if (!shiftDate || !shiftCode) {
          toast.error(t('staff.leave.validationShift'));
          return;
        }
        payload.shiftDate = shiftDate;
        payload.shiftCode = shiftCode;
      }

      createMutation.mutate(payload);
    },
  });

  const formGuard = useFormModalGuard<LeaveRequestForm>({
    guardId: 'leave-request-form-modal-guard',
    form,
    onClose,
  });

  const formFields = useMemo<FormFieldConfig<LeaveRequestForm>[]>(() => {
    const today = new Date();
    return [
      {
        type: 'select',
        name: 'leaveKind',
        label: t('staff.leave.labelKind'),
        options: [
          { value: 'DAILY', label: t('common.leaveKinds.DAILY') },
          { value: 'SHIFT', label: t('common.leaveKinds.SHIFT') },
        ],
        required: true,
      },
      {
        type: 'select',
        name: 'leaveType',
        label: t('staff.leave.labelType'),
        options: [
          { value: '', label: t('common.leaveTypes.NONE', '-- Chọn loại hình nghỉ --') },
          { value: 'ANNUAL_LEAVE', label: t('common.leaveTypes.ANNUAL_LEAVE') },
          { value: 'SICK_LEAVE', label: t('common.leaveTypes.SICK_LEAVE') },
          { value: 'PERSONAL', label: t('common.leaveTypes.PERSONAL') },
          { value: 'UNPAID', label: t('common.leaveTypes.UNPAID') },
          { value: 'MATERNITY', label: t('common.leaveTypes.MATERNITY') },
        ],
        rules: [{ rule: 'NOT_EMPTY' }],
        required: true,
      },
      {
        type: 'date',
        name: 'startDate',
        label: t('staff.leave.labelStart'),
        required: ({ leaveKind }) => leaveKind === 'DAILY',
        hidden: ({ leaveKind }) => leaveKind !== 'DAILY',
        rules: [{ rule: 'MAX_DATE', refField: 'endDate' }],
        min: formatDate(today, 'yyyy-MM-dd'),
      },
      {
        type: 'date',
        name: 'endDate',
        label: t('staff.leave.labelEnd'),
        required: ({ leaveKind }) => leaveKind === 'DAILY',
        hidden: ({ leaveKind }) => leaveKind !== 'DAILY',
        rules: [{ rule: 'MIN_DATE', refField: 'startDate' }],
        min: formatDate(today, 'yyyy-MM-dd'),
      },
      {
        type: 'date',
        name: 'shiftDate',
        label: t('staff.leave.labelShiftDate'),
        required: ({ leaveKind }) => leaveKind === 'SHIFT',
        hidden: ({ leaveKind }) => leaveKind !== 'SHIFT',
        rules: [{ rule: 'MIN_DATE', value: today }],
        min: formatDate(today, 'yyyy-MM-dd'),
      },
      {
        type: 'select',
        name: 'shiftCode',
        label: t('staff.leave.labelShiftCode'),
        placeholder: t('staff.leave.shiftCodePlaceholder', '-- Chọn ca làm việc muốn nghỉ --'),
        options: [
          ...shifts.map((shift) => ({
            value: shift.code,
            label: `${shift.name} (${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)})`,
          })),
        ],
        required: ({ leaveKind }) => leaveKind === 'SHIFT',
        hidden: ({ leaveKind }) => leaveKind !== 'SHIFT',
      },
      {
        type: 'textarea',
        name: 'reason',
        label: t('staff.leave.labelReason'),
        placeholder: t('staff.desired.placeholderReason'),
        rows: 3,
        required: true,
        rules: [{ rule: 'MAX_LENGTH', value: 200 }],
      },
    ];
  }, [t, shifts]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: LeaveRequestCreateForm) => apis.schedule.createLeaveRequest(payload),
    onSuccess: () => {
      toast.success(t('staff.leave.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['staffLeavesPaginated'] });
      queryClient.invalidateQueries({ queryKey: ['staffLeaves'] }); // Invalidate dashboard query too
      onClose();
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      toast.error(
        idempotencyMsg || err?.error?.message || err?.message || t('staff.leave.createError')
      );
    },
  });

  return (
    <Modal
      isOpen={isOpen}
      title={readOnly ? t('staff.leave.modalDetailTitle') : t('staff.leave.modalCreateTitle')}
      readOnly={readOnly}
      closeOnOverlayClick={readOnly}
      isSubmitLoading={createMutation.isPending}
      isSubmitDisabled={createMutation.isPending}
      {...formGuard}
    >
      {request && readOnly ? (
        <>
          <div className="mt-3">
            {/* <div className="d-flex justify-content-between py-2 border-bottom">
                      <span className="text-muted">{t('staff.leave.detailCode')}</span>
                      <span className="fw-bold">#{request.id}</span>
                    </div> */}
            <div className="d-flex justify-content-between py-2 border-bottom">
              <span className="text-muted">{t('staff.leave.detailKind')}</span>
              <span className="fw-bold">{translateLeaveKind(request.leaveKind || '')}</span>
            </div>
            <div className="d-flex justify-content-between py-2 border-bottom">
              <span className="text-muted">{t('staff.leave.detailType')}</span>
              <span className="fw-bold">{translateLeaveType(request.leaveType || '')}</span>
            </div>
            {request.leaveKind === 'DAILY' ? (
              <>
                <div className="d-flex justify-content-between py-2 border-bottom">
                  <span className="text-muted">{t('staff.leave.detailStart')}</span>
                  <span className="fw-bold">{formatDateVi(request.startDate || '')}</span>
                </div>
                <div className="d-flex justify-content-between py-2 border-bottom">
                  <span className="text-muted">{t('staff.leave.detailEnd')}</span>
                  <span className="fw-bold">{formatDateVi(request.endDate || '')}</span>
                </div>
              </>
            ) : (
              <>
                <div className="d-flex justify-content-between py-2 border-bottom">
                  <span className="text-muted">{t('staff.leave.detailShiftDate')}</span>
                  <span className="fw-bold">{formatDateVi(request.shiftDate || '')}</span>
                </div>
                <div className="d-flex justify-content-between py-2 border-bottom">
                  <span className="text-muted">{t('staff.leave.detailShiftCode')}</span>
                  <span className="fw-bold">
                    {shifts.find((s) => s.id === request?.shiftId)?.name || ''}
                  </span>
                </div>
              </>
            )}
            <div className="py-2 border-bottom">
              <span className="text-muted d-block mb-1">{t('staff.leave.detailReason')}</span>
              <p
                className="mb-0 fw-semibold"
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  padding: '8px',
                  borderRadius: '6px',
                }}
              >
                {request.reason || t('staff.leave.reasonEmpty')}
              </p>
            </div>
            <div className="d-flex justify-content-between py-2 border-bottom">
              <span className="text-muted">{t('staff.leave.detailStatus')}</span>
              <span>
                <span
                  className={`badge ${getApproveStatusLabelAndClass(request.status || '').badgeClass}`}
                >
                  {getApproveStatusLabelAndClass(request.status || '').text}
                </span>
              </span>
            </div>
          </div>
        </>
      ) : (
        <CommonForm<LeaveRequestForm>
          id="leaveRequestFormModalId"
          form={form}
          fields={formFields}
        />
      )}
    </Modal>
  );
};

export default LeaveRequestFormModal;
