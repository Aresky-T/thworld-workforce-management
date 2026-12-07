import React, { useMemo } from 'react';
import type { StaffContractResponse } from '@/types/common.types';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/common/Modal';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import { CommonForm, type FormFieldConfig } from '@/components/common/CommonForm';

interface StaffContractForm {
  contractNumber?: string;
  contractType: string;
  effectiveFrom: string;
  effectiveTo: string;
  minHoursPerWeek: number;
  maxHoursPerWeek: number;
  status: string;
}

type StaffContractModalProps = {
  open: boolean;
  contract: StaffContractResponse | null;
  saveButtonDisabled?: boolean;
  closeOnOutsideClick?: boolean;
  onClose: () => void;
  onSubmit: (form: StaffContractForm) => void;
};

const StaffContractModal: React.FC<StaffContractModalProps> = ({
  open,
  contract,
  saveButtonDisabled = false,
  onSubmit,
  onClose,
}) => {
  const { t } = useTranslation();

  // Form states - Contract
  const initialContractValues = useMemo<StaffContractForm>(
    () => ({
      contractNumber: contract?.contractNumber,
      contractType: contract?.contractType || 'FULL_TIME',
      effectiveFrom: contract?.effectiveFrom || '',
      effectiveTo: contract?.effectiveTo || '',
      minHoursPerWeek: contract?.minHoursPerWeek || 30,
      maxHoursPerWeek: contract?.maxHoursPerWeek || 48,
      status: contract?.status || 'D',
    }),
    [contract]
  );

  const form = useForm<StaffContractForm>({
    initialValues: initialContractValues,
    onSubmit,
  });

  const formGuard = useFormModalGuard<StaffContractForm>({
    guardId: 'staff-contract-modal-guard',
    form,
    onClose,
  });

  const fields = useMemo<FormFieldConfig<StaffContractForm>[]>(
    () => [
      {
        name: 'contractNumber',
        label: t('admin.staff.contract.contractNumberLabel'),
        required: contract != null,
        hidden: contract == null,
        readOnly: true,
        colSpan: 2,
      },
      {
        type: 'select',
        name: 'contractType',
        label: t('admin.staff.contract.typeLabel'),
        options: ['FULL_TIME', 'PART_TIME'].map((type) => ({
          value: type,
          label: t(`admin.staff.contract.typeOption.${type}`),
        })),
        required: true,
        colSpan: 2,
      },
      {
        type: 'date',
        name: 'effectiveFrom',
        label: t('admin.staff.contract.effectiveFromLabel'),
        required: true,
        clearable: true,
        rules: [{ rule: 'MAX_DATE', refField: 'effectiveTo' }],
      },
      {
        type: 'date',
        name: 'effectiveTo',
        label: t('admin.staff.contract.effectiveToLabel'),
        required: true,
        clearable: true,
        rules: [{ rule: 'MIN_DATE', refField: 'effectiveFrom' }],
      },
      {
        type: 'number',
        name: 'minHoursPerWeek',
        label: t('admin.staff.contract.minHoursLabel'),
        required: true,
        min: 0,
        max: 168,
        rules: [
          { rule: 'MIN', value: 0 },
          { rule: 'MAX', refField: 'maxHoursPerWeek' },
        ],
      },
      {
        type: 'number',
        name: 'maxHoursPerWeek',
        label: t('admin.staff.contract.maxHoursLabel'),
        required: true,
        min: 0,
        max: 168,
        rules: [
          { rule: 'MIN', refField: 'minHoursPerWeek' },
          { rule: 'MAX', value: 168 },
        ],
      },
      {
        type: 'select',
        name: 'status',
        label: t('admin.staff.contract.statusLabel'),
        required: contract != null,
        hidden: contract == null,
        colSpan: 2,
        options: [
          { id: 'DRAFT', value: 'D' },
          { id: 'PENDING_SIGNATURE', value: 'P' },
          { id: 'ACTIVE', value: 'A' },
          { id: 'SUSPENDED', value: 'S' },
          { id: 'COMPLETED', value: 'C' },
          { id: 'TERMINATED_EARLY', value: 'T' },
        ].map(({ id, value }) => ({
          value,
          label: t(`admin.staff.contract.statusOption.${id}`),
        })),
      },
    ],
    [t, contract]
  );

  return (
    <Modal
      className="staff-contract-modal"
      isOpen={open}
      size='lg'
      title={
        contract
          ? t('admin.staff.contract.modalUpdateTitle')
          : t('admin.staff.contract.modalCreateTitle')
      }
      closeOnOverlayClick={false}
      isSubmitDisabled={saveButtonDisabled}
      {...formGuard}
    >
      <CommonForm id="staffContractFormModalId" columns={2} form={form} fields={fields} />
    </Modal>
  );
};

export default StaffContractModal;
