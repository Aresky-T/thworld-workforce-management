import apis from '@/apis';
import { CommonForm, type FormFieldConfig } from '@/components/common/CommonForm';
import Modal from '@/components/common/Modal';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import type { SkillCreateForm, SkillResponse } from '@/types/common.types';
import type { Nullable } from '@/types/generic.type';
import { CODE_PATTERN } from '@/utils/validate';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useMemo } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

type SkillStatus = 'A' | 'D';

interface SkillFormState {
  code: string;
  name: string;
  description: Nullable<string>;
  status: Nullable<SkillStatus>;
}

interface ModalProps {
  isOpen: boolean;
  skill: SkillResponse | null;
  onClose: () => void;
}

const SkillDetailsModal: React.FC<ModalProps> = ({ isOpen, skill, onClose }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: skillDetailsRes } = useQuery({
    queryKey: ['skillDetails', skill?.id],
    queryFn: () => apis.common.getSkillById(skill?.id || ''),
    enabled: !!skill && !!skill.id,
  });
  const skillDetails = skillDetailsRes?.data.data;

  const initialValues = useMemo<SkillFormState>(
    () => ({
      code: skillDetails?.code || '',
      name: skillDetails?.name || '',
      description: skillDetails?.description || '',
      status: (skillDetails?.status as SkillStatus) || null,
    }),
    [skillDetails]
  );

  // Mutations
  const createMutation = useMutation({
    mutationFn: (form: SkillCreateForm) => apis.common.createSkill(form),
    onSuccess: () => {
      toast.success(t('admin.skill.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['skillsManagerList'] });
      handleClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.error?.message || err.message || t('admin.skill.createError')
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.common.updateSkill(id, payload),
    onSuccess: () => {
      toast.success(t('admin.skill.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['skillsManagerList'] });
      handleClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.error?.message || err.message || t('admin.skill.updateError')
      );
    },
  });

  const handleClose = () => {
    form.reset();
    onClose();
  };

  const handleSubmit = (formData: SkillFormState) => {
    const { code, name, description, status } = formData;
    if (skill?.id) {
      updateMutation.mutate({
        id: skill.id,
        payload: { name, description, status },
      });
    } else {
      createMutation.mutate({ code, name, description: description || undefined });
    }
  };

  const form = useForm<SkillFormState>({
    initialValues,
    onSubmit: handleSubmit,
  });

  const formGuard = useFormModalGuard({
    guardId: 'skillDetailsModalGuard',
    form,
    onClose: handleClose,
  });

  const fields = useMemo<FormFieldConfig<SkillFormState>[]>(
    () => [
      {
        name: 'code',
        label: t('admin.skill.codeLabel'),
        placeholder: t('admin.skill.codePlaceholderForm'),
        hint: t('admin.skill.codeHint'),
        disabled: !!skill,
        clearable: true,
        transform: (code) => String(code).toUpperCase(),
        rules: [{ rule: 'REQUIRED' }, { rule: 'PATTERN', value: CODE_PATTERN }],
      },
      {
        name: 'name',
        label: t('admin.skill.nameLabel'),
        placeholder: t('admin.skill.namePlaceholderForm'),
        clearable: true,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 100 }],
      },
      {
        name: 'description',
        type: 'textarea',
        label: t('admin.skill.descriptionLabel'),
        placeholder: t('admin.skill.descriptionPlaceholder'),
      },
      {
        name: 'status',
        type: 'select',
        label: t('common.table.status'),
        options: [
          { value: 'A', label: t('common.status.active') },
          { value: 'D', label: t('common.status.inactive') },
        ],
        hidden: !skill,
      },
    ],
    [skill, t]
  );

  return (
    <Modal
      isOpen={isOpen}
      title={
        skill
          ? `${t('admin.skill.modalUpdateTitle')} ${skill.code}`
          : t('admin.skill.modalCreateTitle')
      }
      size="lg"
      closeOnOverlayClick={false}
      isSubmitLoading={createMutation.isPending || updateMutation.isPending}
      isSubmitDisabled={createMutation.isPending || updateMutation.isPending}
      {...formGuard}
    >
      <CommonForm<SkillFormState> id="skillDetailsModalId" form={form} fields={fields} />
    </Modal>
  );
};

export default SkillDetailsModal;
