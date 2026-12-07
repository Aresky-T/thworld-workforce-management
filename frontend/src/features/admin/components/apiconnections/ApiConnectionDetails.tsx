import React, { useMemo } from 'react';
import Modal from '@/components/common/Modal';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apis from '@/apis';
import type { ApiConnectionCreateForm, ApiConnectionResponse } from '@/types/auth.types';
import type { ApiAccessLevel, ApiMethod } from '@/types/enumerate.types';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import { CommonForm, type FormFieldConfig } from '@/components/common/CommonForm';

interface ApiConnectionFormState {
  endpoint: string;
  method: ApiMethod | null;
  service: string;
  controller: string;
  accessLevel: ApiAccessLevel;
  description: string | null;
}

const ApiConnectionDetailsModal: React.FC<{
  api: ApiConnectionResponse | null;
  isOpen: boolean;
  onClose: () => void;
}> = ({ api, isOpen, onClose }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Api details state
  const { data: apiDetailsRes } = useQuery({
    queryKey: ['apiConnectionDetails', api?.id],
    queryFn: () => apis.auth.getApiConnectionById(api?.id || ''),
    enabled: api != null && !!api.id,
  });
  const apiDetails = useMemo(() => apiDetailsRes?.data?.data || null, [apiDetailsRes]);

  // Form states
  const initialApiForm = useMemo<ApiConnectionFormState>(
    () => ({
      endpoint: apiDetails?.endpoint || '',
      method: (apiDetails?.method as ApiMethod) || 'GET',
      service: apiDetails?.service || 'COMMON_SERVICE',
      controller: apiDetails?.controller || '',
      accessLevel: (apiDetails?.accessLevel as ApiAccessLevel) || 'P1',
      description: apiDetails?.description || '',
    }),
    [apiDetails]
  );
  const apiForm = useForm<ApiConnectionFormState>({
    initialValues: initialApiForm,
    onSubmit: (formData) => {
      if (createMutation.isPending || updateMutation.isPending) return;

      if (!formData.endpoint) {
        toast.error(t('admin.api.validationError'));
        return;
      }

      const payload: any = { ...formData };
      if (!formData.description) delete payload.description;

      if (api && api.id) {
        updateMutation.mutate({ id: api.id, payload: formData });
      } else {
        createMutation.mutate(payload);
      }
    },
  });
  const apiFormGuard = useFormModalGuard<ApiConnectionFormState>({
    guardId: 'api-connection-modal-guard',
    form: apiForm,
    onClose,
  });

  const inputFields = useMemo<FormFieldConfig<ApiConnectionFormState>[]>(
    () => [
      {
        type: 'select',
        name: 'method',
        label: t('admin.api.method'),
        placeholder: t('admin.api.methodPlaceholder', '-- Chọn phương thức --'),
        options: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].map((m) => ({
          value: m,
          label: m,
        })),
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }],
      },
      {
        name: 'endpoint',
        label: t('admin.api.endpoint'),
        placeholder: t('admin.api.endpointPlaceholder', 'E.g., /api/v1/schedules/**'),
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }],
      },
      {
        type: 'select',
        name: 'service',
        label: t('admin.api.service'),
        placeholder: t('admin.api.servicePlaceholder', '-- Chọn dịch vụ --'),
        options: [
          { value: 'COMMON_SERVICE', label: 'Common Service (Masterdata)' },
          { value: 'AUTH_SERVICE', label: 'Auth Service (Identity)' },
          { value: 'SCHEDULING_SERVICE', label: 'Scheduling Service (Solver)' },
          { value: 'NOTIFY_SERVICE', label: 'Notification Service (WebSocket)' },
        ],
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 50 }],
      },
      {
        name: 'controller',
        label: t('admin.api.controller'),
        placeholder: t('admin.api.controllerPlaceholder', 'E.g., ScheduleJobController...'),
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 100 }],
      },
      {
        type: 'select',
        name: 'accessLevel',
        label: t('admin.api.accessLevelLabel'),
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 50 }],
        options: [
          { value: 'P0', label: t('admin.api.levelP0') },
          { value: 'P1', label: t('admin.api.levelP1') },
          { value: 'P2', label: t('admin.api.levelP2') },
        ],
      },
      {
        type: 'textarea',
        name: 'description',
        label: t('admin.api.descriptionLabel'),
        rows: 3,
      },
    ],
    [t]
  );

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: ApiConnectionCreateForm) => apis.auth.createApiConnection(data),
    onSuccess: () => {
      toast.success(t('admin.api.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['apisList'] });
      onClose();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.api.createError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.auth.updateApiConnection(id, payload),
    onSuccess: () => {
      toast.success(t('admin.api.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['apisList'] });
      onClose();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.api.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  return (
    <Modal
      isOpen={isOpen}
      size='lg'
      title={api ? t('admin.api.modalUpdateTitle') : t('admin.api.modalCreateTitle')}
      closeOnOverlayClick={false}
      isSubmitDisabled={createMutation.isPending || updateMutation.isPending}
      isSubmitLoading={createMutation.isPending || updateMutation.isPending}
      {...apiFormGuard}
    >
      <CommonForm<ApiConnectionFormState>
        id="apiConnectionDetailsModalId"
        form={apiForm}
        fields={inputFields}
      />
    </Modal>
  );
};

export default ApiConnectionDetailsModal;
