import apis from '@/apis';
import { CommonForm, type FormFieldConfig } from '@/components/common/CommonForm';
import Modal from '@/components/common/Modal';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import type { LocationCreateForm, LocationResponse } from '@/types/common.types';
import type { LocationLevel } from '@/types/enumerate.types';
import type { Nullable } from '@/types/generic.type';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

interface LocationDetailsProps {
  isOpen: boolean;
  location: LocationResponse | null;
  parents: LocationResponse[];
  onClose: () => void;
}

interface LocationFormState {
  nameVn: string;
  nameEn: string;
  level?: LocationLevel;
  parentId: Nullable<string>;
}

const normalizeText = (text: string) => {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
};

const LocationDetailsModal: React.FC<LocationDetailsProps> = ({
  isOpen,
  location,
  parents,
  onClose,
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Fetch details info
  const { data: locationDetailsRes } = useQuery({
    queryKey: ['locationDetails', location?.id],
    queryFn: () => apis.common.getLocationById(location?.id || ''),
    enabled: !!location && !!location.id,
  });
  const locationDetails = useMemo(() => locationDetailsRes?.data.data, [locationDetailsRes]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: (form: LocationCreateForm) => apis.common.createLocation(form),
    onSuccess: () => {
      toast.success(t('admin.location.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['locationsList'] });
      onClose();
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.location.createError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.common.updateLocation(id, payload),
    onSuccess: () => {
      toast.success(t('admin.location.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['locationsList'] });
      onClose();
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.location.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  // Form modal State
  const initialValues = useMemo<LocationFormState>(
    () => ({
      nameVn: locationDetails?.nameVn || '',
      nameEn: locationDetails?.nameEn || '',
      level: locationDetails?.level as LocationLevel,
      parentId: locationDetails?.parent?.id || '',
    }),
    [locationDetails]
  );

  const form = useForm<LocationFormState>({
    initialValues,
    onSubmit: ({ nameVn, nameEn, level, parentId }) => {
      if (!nameVn || !nameEn || !level) {
        toast.error(t('admin.location.validationError'));
        return;
      }

      const payload = {
        nameVn,
        nameEn,
        nameNormalized: normalizeText(nameVn),
        level,
        parentId: parentId || undefined,
      };

      if (location && location.id) {
        updateMutation.mutate({ id: location.id, payload });
      } else {
        createMutation.mutate(payload);
      }
    },
  });

  const formGuard = useFormModalGuard<LocationFormState>({
    guardId: 'location-details-modal-duard',
    form,
    onClose: () => {
      form.reset();
      onClose();
    },
  });

  const getLevelLabel = useCallback(
    (lvl: string) => {
      switch (lvl) {
        case 'CTR':
          return t('admin.location.levels.CTR');
        case 'PRO':
          return t('admin.location.levels.PRO');
        case 'CTY':
          return t('admin.location.levels.CTY');
        case 'DIS':
          return t('admin.location.levels.DIS');
        case 'WAR':
          return t('admin.location.levels.WAR');
        case 'STR':
          return t('admin.location.levels.STR');
        case 'HOU':
          return t('admin.location.levels.HOU');
        default:
          return lvl;
      }
    },
    [t]
  );

  const parentOptions = useMemo(
    () =>
      parents
        .filter((l) => (!location || l !== location.id) && l.level && l.nameVn)
        .map((l) => ({
          value: l?.id || '',
          label: `${l.nameVn} (${getLevelLabel(l.level || '')})`,
        })),
    [parents, getLevelLabel, location]
  );

  const fields = useMemo<FormFieldConfig<LocationFormState>[]>(
    () => [
      {
        name: 'nameVn',
        label: t('admin.location.nameVnLabel'),
        placeholder: t('admin.location.nameVnPlaceholderForm'),
        rules: [{ rule: 'REQUIRED' }],
      },
      {
        name: 'nameEn',
        label: t('admin.location.nameEnLabel'),
        placeholder: t('admin.location.nameEnPlaceholderForm'),
        rules: [{ rule: 'REQUIRED' }],
      },
      {
        type: 'select',
        name: 'level',
        label: t('admin.location.levelLabel'),
        rules: [{ rule: 'REQUIRED' }],
        options: [
          {
            value: '',
            label: t('admin.location.levelOptions.emptyLevelSelected', '-- Chọn cấp địa điểm --'),
          },
          { value: 'CTR', label: t('admin.location.levelOptions.CTR') },
          { value: 'PRO', label: t('admin.location.levelOptions.PRO') },
          { value: 'CTY', label: t('admin.location.levelOptions.CTY') },
          { value: 'DIS', label: t('admin.location.levelOptions.DIS') },
          { value: 'WAR', label: t('admin.location.levelOptions.WAR') },
          { value: 'STR', label: t('admin.location.levelOptions.STR') },
          { value: 'HOU', label: t('admin.location.levelOptions.HOU') },
        ],
      },
      {
        type: 'select',
        name: 'parentId',
        label: t('admin.location.belongsToLabel'),
        options: [{ value: '', label: t('admin.location.belongsToRoot') }, ...parentOptions],
      },
    ],
    [parentOptions, t]
  );

  return (
    <Modal
      isOpen={isOpen}
      title={location ? t('admin.location.modalUpdateTitle') : t('admin.location.modalCreateTitle')}
      size="lg"
      isSubmitLoading={createMutation.isPending || updateMutation.isPending}
      isSubmitDisabled={createMutation.isPending || updateMutation.isPending}
      closeOnOverlayClick={false}
      {...formGuard}
    >
      <CommonForm<LocationFormState> id="locationDetailsModalId" form={form} fields={fields} />
    </Modal>
  );
};

export default LocationDetailsModal;
