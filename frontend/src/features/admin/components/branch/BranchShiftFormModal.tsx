import type { ShiftResponse } from '@/types/common.types';
import React, { useMemo } from 'react';
import Modal from '@/components/common/Modal';
import { useTranslation } from 'react-i18next';
import CommonForm, { type FormFieldConfig } from '@/components/common/CommonForm';
import { CODE_PATTERN } from '@/utils/validate';
import useForm, { useFormModalGuard } from '@/hooks/useForm';

export type ShiftForm = {
  shiftCode: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  shiftType: string;
  breakMinutes: number;
  colorCode: string;
  shiftStatus: 'A' | 'D';
};

type BranchShiftFormModalProps = {
  open: boolean;
  shift: ShiftResponse | null;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (formData: ShiftForm) => void;
};

const BRANCH_SHIFT_FORM_GUARD_ID = 'branch-shift-form-guard';

const BranchShiftFormModal: React.FC<BranchShiftFormModalProps> = ({
  open,
  shift,
  isPending,
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const isEditMode = Boolean(shift);

  const initialValues = useMemo<ShiftForm>(
    () => ({
      shiftCode: shift?.code || '',
      shiftName: shift?.name || '',
      startTime: shift?.startTime || '08:00:00',
      endTime: shift?.endTime || '17:00:00',
      durationHours: shift?.durationHours ?? 8,
      shiftType: shift?.shiftType || 'REGULAR',
      breakMinutes: shift?.breakMinutes ?? 60,
      colorCode: shift?.colorCode || '#3b82f6',
      shiftStatus: (shift?.status as 'A' | 'D') || 'A',
    }),
    [shift]
  );

  const form = useForm<ShiftForm>({
    initialValues,
    normalize: (v) => ({
      ...v,
      shiftCode: v.shiftCode.trim().toUpperCase(),
      shiftName: v.shiftName.trim(),
      durationHours: Number(v.durationHours),
      breakMinutes: Number(v.breakMinutes),
    }),
    onSubmit,
  });

  const modalGuard = useFormModalGuard({
    form,
    guardId: BRANCH_SHIFT_FORM_GUARD_ID,
    onClose,
  });

  const fields = useMemo<FormFieldConfig<ShiftForm>[]>(() => {
    const isCreateMode = !shift && !isEditMode;
    return [
      {
        name: 'shiftCode',
        label: t('admin.branch.shift.codeLabel'),
        placeholder: t('admin.branch.shift.codePlaceholder') || '',
        disabled: isEditMode,
        clearable: true,
        colSpan: 2,
        transform: (v) => String(v).toUpperCase().replace(/\s+/g, '_'),
        rules: [
          { rule: 'REQUIRED' },
          { rule: 'NOT_EMPTY' },
          { rule: 'MAX_LENGTH', value: 50 },
          { rule: 'PATTERN', value: CODE_PATTERN },
        ],
      },
      {
        name: 'shiftName',
        label: t('admin.branch.shift.nameLabel'),
        placeholder: t('admin.branch.shift.namePlaceholder') || '',
        clearable: true,
        colSpan: 2,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 150 }],
      },
      {
        type: 'time',
        name: 'startTime',
        label: t('admin.branch.shift.startTimeLabel'),
        colSpan: 1,
        rules: [{ rule: 'REQUIRED' }],
        step: 5, // nhảy 5 phút
      },
      {
        type: 'time',
        name: 'endTime',
        label: t('admin.branch.shift.endTimeLabel'),
        colSpan: 1,
        rules: [{ rule: 'REQUIRED' }],
        step: 5, // nhảy 5 phút
      },
      {
        type: 'number',
        name: 'durationHours',
        label: t('admin.branch.shift.durationLabel'),
        step: 0.5,
        min: 0,
        max: 24,
        colSpan: 1,
        rules: [
          { rule: 'REQUIRED' },
          { rule: 'NUMBER' },
          { rule: 'GREATER_THAN', value: 0 },
          { rule: 'MAX', value: 24 },
        ],
      },
      {
        type: 'number',
        name: 'breakMinutes',
        label: t('admin.branch.shift.breakLabel'),
        min: 0,
        colSpan: 1,
        rules: [
          { rule: 'NUMBER' },
          { rule: 'GREATER_THAN', value: 0 },
          {
            rule: 'CUSTOM',
            validator: (breakMinutes, { durationHours }) =>
              Number(breakMinutes) <= Number(durationHours) * 60,
            message: t('common.validation.max', {
              field: t('admin.branch.shift.breakLabel'),
              value: t('admin.branch.shift.durationLabel'),
            }),
          },
        ],
      },
      {
        type: 'color',
        name: 'colorCode',
        label: t('admin.branch.shift.colorLabel'),
        colSpan: isCreateMode ? 2 : 1,
      },
      {
        type: 'select',
        name: 'shiftStatus',
        label: t('common.table.status'),
        colSpan: 1,
        options: [
          { value: 'A', label: t('common.status.active') },
          { value: 'D', label: t('common.status.inactive') },
        ],
        rules: [{ rule: 'REQUIRED' }],
        hidden: isCreateMode,
      },
    ];
  }, [shift, isEditMode, t]);

  return (
    <Modal
      isOpen={open}
      title={
        isEditMode
          ? t('admin.branch.shift.modalUpdateTitle')
          : t('admin.branch.shift.modalCreateTitle')
      }
      size="lg"
      overlayStyle={{ zIndex: 10000 }}
      closeOnOverlayClick={false}
      isSubmitDisabled={isPending}
      isSubmitLoading={isPending}
      {...modalGuard}
    >
      <CommonForm<ShiftForm> id="branchShiftFormModalId" form={form} columns={2} fields={fields} />
    </Modal>
  );
};

export default BranchShiftFormModal;
