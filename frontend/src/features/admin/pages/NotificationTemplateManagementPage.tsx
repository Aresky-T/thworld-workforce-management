import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Edit2, Trash2, Bell } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import AdminLayout from '@/layouts/AdminLayout';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import { formatDateTimeVi } from '@/utils/dateHelper';
import type {
  NotificationTemplateFilter,
  NotificationTemplateResponse,
} from '@/types/notification-template.types';
import NotificationTemplateDetailsModal from '../components/notification/NotificationTemplateDetailsModal';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const NotificationTemplateManagementPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'modifiedAt', direction: 'desc' },
    { colId: 'createdAt', direction: 'desc' },
  ]);

  const [apiFilters, setApiFilters] = useState<NotificationTemplateFilter>({
    code: '',
    name: '',
    entityType: '',
    actionUrlTemplate: '',
  });

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplateResponse | null>(null);

  // Fetch templates query
  const { data: templatesRes, isLoading } = useQuery({
    queryKey: [
      'notificationTemplatesList',
      page,
      size,
      sorts,
      apiFilters.code,
      apiFilters.name,
      apiFilters.entityType,
      apiFilters.actionUrlTemplate,
    ],
    queryFn: () => {
      const filters: any = { ...apiFilters };
      for (const key in apiFilters) {
        if (!Object.hasOwn(apiFilters, key)) continue;
        const castKey = key as keyof typeof apiFilters;
        const value = apiFilters[castKey];
        if (!value) delete filters[castKey];
      }
      return api.common.getNotificationTemplates(
        { ...filters },
        { page, size, sort: buildSortParam(sorts) }
      );
    },
  });

  const templatesData = templatesRes?.data?.data;
  const templates = templatesData?.content || [];
  const totalPages = templatesData?.totalPages || 1;
  const totalElements = templatesData?.totalElements || 0;

  // Mutations
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.common.deleteNotificationTemplate(id),
    onSuccess: () => {
      toast.success(t('admin.notificationTemplate.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['notificationTemplatesList'] });
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        t('admin.notificationTemplate.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const handleOpenCreate = () => {
    setEditingTemplate(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tpl: NotificationTemplateResponse) => {
    setEditingTemplate(tpl);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setEditingTemplate(null);
    setIsModalOpen(false);
  };

  const handleDelete = async (id: string, codeVal: string) => {
    const confirm = await showConfirm(
      t('admin.notificationTemplate.deleteConfirm', { code: codeVal }),
      {
        title: t('admin.notificationTemplate.deleteTitle'),
        confirmText: t('admin.notificationTemplate.deleteConfirmBtn'),
        cancelText: t('common.action.cancel'),
        type: 'danger',
      }
    );
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <AdminLayout
      title={
        <div className="d-flex align-items-center gap-2">
          <Bell size={18} className="text-primary" />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
            {t('admin.notificationTemplate.title')}
          </h3>
        </div>
      }
      onAdd={handleOpenCreate}
      addLabel={t('admin.notificationTemplate.addNew')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'code',
              label: t('admin.notificationTemplate.codeLabel'),
              placeholder: t('admin.notificationTemplate.codePlaceholderForm') || '',
            },
            {
              name: 'name',
              label: t('admin.notificationTemplate.nameLabel'),
              placeholder: t('admin.notificationTemplate.namePlaceholderForm') || '',
            },
            {
              name: 'actionUrlTemplate',
              label: t('admin.notificationTemplate.actionUrlTemplateLabel'),
              placeholder: t('admin.notificationTemplate.actionUrlTemplatePlaceholder') || '',
            },
            {
              name: 'entityType',
              label: t('admin.notificationTemplate.entityTypeLabel'),
              type: 'select',
              options: [
                { label: t('admin.notificationTemplate.entityTypePlaceHolder'), value: '' },
                {
                  label: t('admin.notificationTemplate.entityTypes.SCHEDULE'),
                  value: 'SCHEDULE',
                },
                {
                  label: t('admin.notificationTemplate.entityTypes.LEAVE_REQUEST'),
                  value: 'LEAVE_REQUEST',
                },
                {
                  label: t('admin.notificationTemplate.entityTypes.DESIRED_SHIFT_REQUEST'),
                  value: 'DESIRED_SHIFT_REQUEST',
                },
                {
                  label: t('admin.notificationTemplate.entityTypes.SHIFT_SWAP_REQUEST'),
                  value: 'SHIFT_SWAP_REQUEST',
                },
              ],
            },
          ]}
          initialValues={apiFilters}
          onSearch={(filters) => {
            setApiFilters({
              code: filters.code || '',
              name: filters.name || '',
              actionUrlTemplate: filters.actionUrlTemplate || '',
              entityType: filters.entityType || '',
            });
            setPage(0);
          }}
          showReset
          onReset={() => {
            setApiFilters({
              code: '',
              name: '',
              actionUrlTemplate: '',
              entityType: '',
            });
            setPage(0);
          }}
        />
      }
      modal={
        <NotificationTemplateDetailsModal
          isOpen={editingTemplate !== null || isModalOpen}
          template={editingTemplate}
          onClose={handleCloseModal}
        />
      }
    >
      <DataGrid
        showTitle
        title={t('admin.notificationTemplate.listTitle', 'Danh sách mẫu thông báo')}
        rows={templates}
        showIndexColumn
        showActionColumn
        loading={isLoading}
        emptyDataText={t('admin.notificationTemplate.noTemplatesFound')}
        loadingText={t('admin.notificationTemplate.loadingTemplates')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('admin.notificationTemplate.codeHeader'),
            sortable: true,
            render: (tpl) => (
              <code>
                <strong>{tpl.code}</strong>
              </code>
            ),
          },
          {
            id: 'name',
            header: t('admin.notificationTemplate.nameHeader'),
            sortable: true,
            render: (tpl) => <strong className="text-nowrap">{tpl.name}</strong>,
          },
          {
            id: 'entityType',
            header: t('admin.notificationTemplate.entityTypeHeader'),
            sortable: true,
            render: (tpl) => (
              <span className="badge badge-primary">
                {t(`admin.notificationTemplate.entityTypes.${tpl.entityType}`)}
              </span>
            ),
          },
          {
            id: 'supportsInApp',
            header: t('admin.notificationTemplate.inAppHeader'),
            align: 'center',
            render: (tpl) => (
              <span className={`badge ${tpl.supportsInApp ? 'badge-success' : 'badge-secondary'}`}>
                {tpl.supportsInApp
                  ? t('admin.notificationTemplate.status.on')
                  : t('admin.notificationTemplate.status.off')}
              </span>
            ),
          },
          {
            id: 'supportsEmail',
            header: t('admin.notificationTemplate.emailHeader'),
            align: 'center',
            render: (tpl) => (
              <span className={`badge ${tpl.supportsEmail ? 'badge-success' : 'badge-secondary'}`}>
                {tpl.supportsEmail
                  ? t('admin.notificationTemplate.status.on')
                  : t('admin.notificationTemplate.status.off')}
              </span>
            ),
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (tpl) => (
              <span className="badge badge-outline">
                {tpl.createdAt ? formatDateTimeVi(tpl.createdAt) : '-'}
              </span>
            ),
          },
          {
            id: 'modifiedAt',
            header: t('common.table.modifiedAt'),
            sortable: true,
            render: (tpl) => (
              <span className="badge badge-outline">
                {tpl.modifiedAt ? formatDateTimeVi(tpl.modifiedAt) : '-'}
              </span>
            ),
          },
        ]}
        actionColumnRender={(tpl) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(tpl);
              }}
              className="btn btn-outline btn-sm d-flex align-items-center gap-1"
              title={t('common.action.edit') || ''}
            >
              <Edit2 size={12} />
              <span>{t('common.action.edit')}</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(tpl.id, tpl.code);
              }}
              className="btn btn-danger btn-sm d-flex align-items-center gap-1"
              title={t('common.action.delete') || ''}
            >
              <Trash2 size={12} />
              <span>{t('common.action.delete')}</span>
            </button>
          </div>
        )}
        pagination={{
          page,
          size,
          setPage,
          setSize,
          totalPages,
          totalElements,
          show: totalElements > 0,
        }}
      />
    </AdminLayout>
  );
};

export default NotificationTemplateManagementPage;
