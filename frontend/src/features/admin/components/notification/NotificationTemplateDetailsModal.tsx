import apis from '@/apis';
import Modal from '@/components/common/Modal';
import type {
  EntityType,
  NotificationPermissionRequest,
  NotificationTemplateRequest,
  NotificationTemplateResponse,
} from '@/types/notification-template.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
// import { Info } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import NotificationTemplateDetailsPermissionTab from './NotificationTemplateDetailsPermissionTab';
import type { GroupResponse } from '@/types/auth.types';
import { CommonForm, type FormItemConfig } from '@/components/common/CommonForm';
import { CODE_PATTERN } from '@/utils/validate';
import useForm, { useFormModalGuard } from '@/hooks/useForm';

export interface NotificationTemplateFormState {
  code: string;
  name: string;
  description: string;
  entityType: EntityType;
  supportsInApp: boolean;
  supportsEmail: boolean;
  scope: string;
  titleTemplate: string;
  bodyTemplate: string;
  actionUrlTemplate: string;
}

const ENTITY_TYPES: string[] = [
  'SCHEDULE',
  'LEAVE_REQUEST',
  'DESIRED_SHIFT_REQUEST',
  'SHIFT_SWAP_REQUEST',
];

// Helper to parse placeholders from templates (e.g. {{placeholderName}})
const extractPlaceholders = (templateStr: string): string[] => {
  if (!templateStr) return [];
  const placeholders = new Set<string>();
  let index = 0;
  while ((index = templateStr.indexOf('{{', index)) !== -1) {
    const end = templateStr.indexOf('}}', index);
    if (end !== -1) {
      const val = templateStr.substring(index + 2, end).trim();
      if (val) {
        placeholders.add(val);
      }
      index = end + 2;
    } else {
      break;
    }
  }
  return Array.from(placeholders);
};

export const NotificationTemplateDetailsModal: React.FC<{
  template: NotificationTemplateResponse | null;
  isOpen: boolean;
  onClose: () => void;
}> = ({ template, isOpen, onClose }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Form states
  const [extractedKeywords, setExtractedKeywords] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<NotificationPermissionRequest[]>([]);

  const { data: templateDetailsRes } = useQuery({
    queryKey: ['templateDetails', template?.code],
    queryFn: () => apis.common.getNotificationTemplateById(template?.id || ''),
    enabled: template != null,
  });
  const templateDetails = templateDetailsRes?.data.data;

  // Fetch available groups list
  const { data: groupsRes } = useQuery({
    queryKey: ['templateGroupsList'],
    queryFn: () =>
      apis.auth.getAllGroups({ status: 'A' }, { page: 0, size: 1000, sort: ['code,desc'] }),
  });
  const groups: GroupResponse[] = useMemo(() => groupsRes?.data.data?.content || [], [groupsRes]);

  const createMutation = useMutation({
    mutationFn: (data: NotificationTemplateRequest) => apis.common.createNotificationTemplate(data),
    onSuccess: () => {
      toast.success(t('admin.notificationTemplate.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['notificationTemplatesList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        t('admin.notificationTemplate.createError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: NotificationTemplateRequest }) =>
      apis.common.updateNotificationTemplate(id, payload),
    onSuccess: () => {
      toast.success(t('admin.notificationTemplate.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['notificationTemplatesList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        t('admin.notificationTemplate.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const handleCloseModal = () => {
    setExtractedKeywords([]);
    onClose();
  };

  const isEdit = useMemo(() => template != null, [template]);

  const initialFormValues = useMemo<NotificationTemplateFormState>(
    () => ({
      code: template?.code || '',
      name: template?.name || '',
      description: template?.description || '',
      entityType: template?.entityType || 'SCHEDULE',
      supportsInApp: template?.supportsInApp || true,
      supportsEmail: template?.supportsEmail || false,
      scope: template?.scope || '',
      titleTemplate: template?.titleTemplate || '',
      bodyTemplate: template?.bodyTemplate || '',
      actionUrlTemplate: template?.actionUrlTemplate || '',
    }),
    [template]
  );

  const form = useForm<NotificationTemplateFormState>({
    initialValues: initialFormValues,
    onSubmit: (values) => {
      const { code, name, description, scope, titleTemplate, bodyTemplate, actionUrlTemplate } =
        values;
      if (!code || !name || !titleTemplate || !bodyTemplate) {
        toast.error(t('admin.notificationTemplate.validationError'));
        return;
      }

      const payload: NotificationTemplateRequest = {
        ...values,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        description: description.trim() || undefined,
        titleTemplate: titleTemplate.trim(),
        bodyTemplate: bodyTemplate.trim(),
        actionUrlTemplate: actionUrlTemplate.trim() || undefined,
        scope: scope || 'UNKNOWN_SCOPE',
        keywords: extractedKeywords,
        permissions: permissions
      };

      if (template) {
        updateMutation.mutate({ id: template.id, payload });
      } else {
        createMutation.mutate(payload);
      }
    },
  });

  const formGuard = useFormModalGuard<NotificationTemplateFormState>({
    guardId: 'notification-template-details-modal-guard',
    form,
    onClose,
  });

  const fields = useMemo<FormItemConfig<NotificationTemplateFormState>[]>(
    () => [
      {
        kind: 'group',
        // id: 'general',
        columns: 2,
        fields: [
          {
            name: 'code',
            label: t('admin.notificationTemplate.codeLabel'),
            placeholder: t('admin.notificationTemplate.codePlaceholderForm') || '',
            required: true,
            disabled: isEdit,
            transform: (v) => String(v).toUpperCase(),
            rules: [{ rule: 'NOT_EMPTY' }, { rule: 'PATTERN', value: CODE_PATTERN }],
          },
          {
            name: 'name',
            label: t('admin.notificationTemplate.nameLabel'),
            placeholder: t('admin.notificationTemplate.namePlaceholderForm') || '',
            required: true,
            rules: [{ rule: 'NOT_EMPTY' }],
          },
          {
            name: 'entityType',
            label: t('admin.notificationTemplate.entityTypeLabel'),
            type: 'select',
            required: true,
            options: [
              { value: '', label: t('admin.notificationTemplate.scopeType.NONE') },
              ...ENTITY_TYPES.map((value) => ({
                value,
                label: t(`admin.notificationTemplate.entityTypes.${value}`),
              })),
            ],
            clearable: true,
          },
          {
            name: 'scope',
            label: t('admin.notificationTemplate.scopeTypeLabel'),
            type: 'select',
            options: [
              { value: '', label: t('admin.notificationTemplate.scopeType.NONE') },
              {
                value: 'SAME_BRANCH',
                label: t('admin.notificationTemplate.scopeType.SAME_BRANCH'),
              },
            ],
            required: true,
            clearable: true,
          },
          {
            name: 'description',
            label: t('admin.notificationTemplate.descriptionLabel'),
            type: 'textarea',
            placeholder: t('admin.notificationTemplate.descriptionPlaceholder') || '',
            rows: 2,
            colSpan: 2,
          },
        ],
      },
      {
        kind: 'group',
        id: 'templates',
        label: 'Biểu mẫu thông báo',
        description: t('admin.notificationTemplate.syntaxHint'),
        fields: [
          {
            name: 'titleTemplate',
            label: t('admin.notificationTemplate.titleTemplateLabel'),
            placeholder: t('admin.notificationTemplate.titleTemplatePlaceholder') || '',
            required: true,
            rules: [{ rule: 'NOT_EMPTY' }],
          },
          {
            name: 'bodyTemplate',
            label: t('admin.notificationTemplate.bodyTemplateLabel'),
            type: 'textarea',
            placeholder: t('admin.notificationTemplate.bodyTemplatePlaceholder') || '',
            rows: 3,
            required: true,
            rules: [{ rule: 'NOT_EMPTY' }],
          },
          {
            name: 'actionUrlTemplate',
            label: t('admin.notificationTemplate.actionUrlTemplateLabel'),
            placeholder: t('admin.notificationTemplate.actionUrlTemplatePlaceholder') || '',
          },
        ],
      },
      {
        name: 'supportsInApp',
        label: t('admin.notificationTemplate.supportsInAppLabel'),
        type: 'checkbox',
        colSpan: 2,
      },
      {
        name: 'supportsEmail',
        label: t('admin.notificationTemplate.supportsEmailLabel'),
        type: 'checkbox',
        colSpan: 2,
      },
    ],
    [isEdit, t]
  );

  // Update extracted keywords in real-time when templates change
  useEffect(() => {
    function handleExtractKeywords() {
      const { titleTemplate, bodyTemplate, actionUrlTemplate } = form.values;
      const kwSet = new Set<string>([
        ...extractPlaceholders(titleTemplate),
        ...extractPlaceholders(bodyTemplate),
        ...extractPlaceholders(actionUrlTemplate),
      ]);
      setExtractedKeywords(Array.from(kwSet));
    }
    handleExtractKeywords();
  }, [form.values]);

  useEffect(() => {
    function handleSyncTemplateToForm() {
      setExtractedKeywords(templateDetails?.keywords || []);
      setPermissions(
        templateDetails?.permissions?.map((p) => ({
          permissionType: p.permissionType,
          groupCode: p.groupCode,
        })) || []
      );
    }
    handleSyncTemplateToForm();
  }, [templateDetails]);

  return (
    <Modal
      isOpen={isOpen}
      size="xl"
      title={
        template
          ? `${t('admin.notificationTemplate.modalUpdateTitle')} "${template.code}"`
          : t('admin.notificationTemplate.modalCreateTitle')
      }
      closeOnOverlayClick={false}
      // onClose={handleCloseModal}
      // onSubmit={handleSubmit}
      isSubmitDisabled={createMutation.isPending || updateMutation.isPending}
      multipleTabs
      tabItems={[
        {
          show: true,
          id: 'permission',
          name: t('admin.notificationTemplate.tabPermission'),
          title: t('admin.notificationTemplate.permissionTitle'),
          description: t('admin.notificationTemplate.permissionDescription'),
          component: (
            <NotificationTemplateDetailsPermissionTab
              permissions={permissions}
              groups={groups}
              onPermissionChange={(permissions) => setPermissions(permissions)}
            />
          ),
        },
      ]}
      {...formGuard}
    >
      <CommonForm<NotificationTemplateFormState> columns={2} form={form} fields={fields} />
      {/* Real-time extracted keywords list */}
      <div className="mb-3 mt-4">
        <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>
          {t('admin.notificationTemplate.extractedKeywordsLabel')}
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', minHeight: '26px' }}>
          {extractedKeywords.length > 0 ? (
            extractedKeywords.map((kw) => (
              <span
                key={kw}
                className="badge badge-primary"
                style={{
                  fontSize: '0.75rem',
                  padding: '4px 8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                {kw}
              </span>
            ))
          ) : (
            <span className="text-muted" style={{ fontSize: '0.75rem', fontStyle: 'italic' }}>
              {t('admin.notificationTemplate.noKeywordsExtracted')}
            </span>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default NotificationTemplateDetailsModal;
