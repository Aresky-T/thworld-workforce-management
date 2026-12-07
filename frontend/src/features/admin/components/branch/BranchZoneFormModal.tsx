import type { ZoneResponse } from '@/types/common.types';
import type { ActiveStatus } from '@/types/enumerate.types';
import React, { useMemo } from 'react';
import Modal from '@/components/common/Modal';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import apis from '@/apis';
import CommonForm, { type FormFieldConfig } from '@/components/common/CommonForm';
import { CODE_PATTERN } from '@/utils/validate';
import useForm, { useFormModalGuard } from '@/hooks/useForm';

export type ZoneForm = {
  zoneCode: string;
  zoneName: string;
  zoneCapacity?: number;
  zoneDescription?: string;
  zoneStatus: ActiveStatus;
};

type BranchZoneFormModalProps = {
  open: boolean;
  zone: ZoneResponse | null;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (form: ZoneForm) => void;
};

const BRANCH_ZONE_FORM_GUARD_ID = 'branch-zone-form-guard';

const BranchZoneFormModal: React.FC<BranchZoneFormModalProps> = ({
  open,
  zone,
  isPending,
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const isEditMode = Boolean(zone);

  const { data: zoneDetailsRes } = useQuery({
    queryKey: ['branchZoneDetails', zone?.id],
    queryFn: () => apis.common.getZoneById(zone!.id),
    enabled: open && !!zone?.id,
  });
  const zoneDetails = zoneDetailsRes?.data?.data;

  const initialValues = useMemo<ZoneForm>(() => {
    const source = zoneDetails;
    return {
      zoneCode: source?.code || '',
      zoneName: source?.name || '',
      zoneCapacity: source?.capacity,
      zoneDescription: source?.description || '',
      zoneStatus: source?.status || 'A',
    };
  }, [zoneDetails]);

  const form = useForm<ZoneForm>({
    initialValues,
    normalize: (v) => ({
      zoneCode: v.zoneCode.trim().toUpperCase(),
      zoneName: v.zoneName.trim(),
      zoneCapacity: Number(v.zoneCapacity),
      zoneDescription: v.zoneDescription?.trim() || '',
      zoneStatus: v.zoneStatus || 'A',
    }),
    onSubmit,
  });

  const modalGuard = useFormModalGuard({
    form,
    guardId: BRANCH_ZONE_FORM_GUARD_ID,
    onClose,
  });

  const fields = useMemo<FormFieldConfig<ZoneForm>[]>(() => {
    const isCreateMode = !zone && !isEditMode;
    return [
      {
        name: 'zoneCode',
        label: t('admin.branch.zone.codeLabel'),
        placeholder: t('admin.branch.zone.codePlaceholder'),
        disabled: isEditMode,
        clearable: true,
        transform: (v) => String(v).toUpperCase().replace(/\s+/g, '_'),
        rules: [
          { rule: 'REQUIRED' },
          { rule: 'NOT_EMPTY' },
          { rule: 'MAX_LENGTH', value: 50 },
          { rule: 'PATTERN', value: CODE_PATTERN },
        ],
      },
      {
        name: 'zoneName',
        label: t('admin.branch.zone.nameLabel'),
        placeholder: t('admin.branch.zone.namePlaceholder') || '',
        clearable: true,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 150 }],
      },
      {
        type: 'number',
        name: 'zoneCapacity',
        label: t('admin.branch.zone.capacityLabel'),
        min: 1,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NUMBER' }, { rule: 'MIN', value: 1 }],
      },
      {
        type: 'textarea',
        name: 'zoneDescription',
        label: t('admin.branch.zone.descriptionLabel'),
        placeholder: t('admin.branch.zone.descriptionPlaceholder') || '',
        rows: 2,
        clearable: true,
        rules: [{ rule: 'MAX_LENGTH', value: 500 }],
      },
      {
        type: 'select',
        name: 'zoneStatus',
        label: t('common.table.status'),
        options: [
          { value: 'A', label: t('common.status.active') },
          { value: 'D', label: t('common.status.inactive') },
        ],
        rules: [{ rule: 'REQUIRED' }],
        hidden: isCreateMode,
      },
    ];
  }, [zone, isEditMode, t]);

  return (
    <Modal
      isOpen={open}
      title={
        isEditMode
          ? t('admin.branch.zone.modalUpdateTitle')
          : t('admin.branch.zone.modalCreateTitle')
      }
      size="lg"
      overlayStyle={{ zIndex: 10000 }}
      closeOnOverlayClick={false}
      isSubmitDisabled={isPending}
      isSubmitLoading={isPending}
      {...modalGuard}
    >
      <CommonForm<ZoneForm> id="branchZoneFormModalId" form={form} columns={1} fields={fields} />
    </Modal>
  );
};

export default BranchZoneFormModal;
