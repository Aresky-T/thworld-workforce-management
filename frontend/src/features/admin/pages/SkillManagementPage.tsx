import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Edit2, Trash2 } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import AdminLayout from '@/layouts/AdminLayout';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import { formatDateTimeVi } from '@/utils/dateHelper';
import type { SkillResponse } from '@/types/common.types';
import type { Nullable } from '@/types/generic.type';
import SkillDetailsModal from '../components/skill/SkillDetailsModal';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const SkillManagementPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters & Pagination state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'modifiedAt', direction: 'desc' },
    { colId: 'createdAt', direction: 'desc' },
  ]);

  // Active query parameters
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [isOpen, setIsOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Nullable<SkillResponse>>(null);

  // Query: Fetch skills list
  const { data: skillsRes, isLoading } = useQuery({
    queryKey: ['skillsManagerList', page, size, sorts, filterCode, filterName, filterStatus],
    queryFn: () =>
      api.common.getAllSkillsWithFilter(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
  });

  const skillsData = skillsRes?.data?.data;
  const skillsList = skillsData?.content || [];
  const totalPages = skillsData?.totalPages || 0;
  const totalElements = skillsData?.totalElements || 0;

  // Mutations
  const deleteMutation = useMutation({
    mutationFn: (skillId: string) => api.common.deleteSkill(skillId),
    onSuccess: () => {
      toast.success(t('admin.skill.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['skillsManagerList'] });
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.error?.message || err.message || t('admin.skill.deleteError')
      );
    },
  });

  // Action handlers
  const handleOpenCreate = () => {
    setEditingSkill(null);
    setIsOpen(true);
  };

  const handleOpenEdit = (skill: SkillResponse) => {
    setEditingSkill(skill);
    setIsOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    const confirm = await showConfirm(t('admin.skill.deleteConfirm', { name }), {
      title: t('admin.skill.deleteTitle'),
      confirmText: t('admin.skill.deleteConfirmBtn'),
      cancelText: t('common.action.cancel'),
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <AdminLayout
      title={t('admin.skill.title')}
      onAdd={handleOpenCreate}
      addLabel={t('admin.skill.addNew')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'code',
              label: t('admin.skill.code'),
              placeholder: t('admin.skill.codePlaceholder'),
            },
            {
              name: 'name',
              label: t('admin.skill.name'),
              placeholder: t('admin.skill.namePlaceholder'),
            },
            {
              name: 'status',
              label: t('common.table.status'),
              type: 'select',
              options: [
                { label: t('admin.skill.allStatus'), value: '' },
                { label: t('common.status.active'), value: 'A' },
                { label: t('common.status.inactive'), value: 'D' },
              ],
            },
          ]}
          initialValues={{
            code: filterCode,
            name: filterName,
            status: filterStatus,
          }}
          onSearch={(filters) => {
            setFilterCode(filters.code || '');
            setFilterName(filters.name || '');
            setFilterStatus(filters.status || '');
            setPage(0);
          }}
          showReset
          onReset={() => {
            setFilterCode('');
            setFilterName('');
            setFilterStatus('');
            setPage(0);
          }}
        />
      }
      modal={
        <SkillDetailsModal
          isOpen={isOpen}
          skill={editingSkill}
          onClose={() => {
            if (editingSkill != null) setEditingSkill(null);
            setIsOpen(false);
          }}
        />
      }
    >
      <DataGrid
        showTitle
        title={t('admin.skill.listTitle', 'Danh sách kỹ năng')}
        rows={skillsList}
        showIndexColumn
        showActionColumn
        loading={isLoading}
        emptyDataText={t('admin.skill.noSkillsFound')}
        loadingText={t('admin.skill.loadingSkills')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('admin.skill.code'),
            sortable: true,
            render: (skill) => (
              <strong>
                <code>{skill.code}</code>
              </strong>
            ),
          },
          {
            id: 'name',
            header: t('admin.skill.name'),
            sortable: true,
            render: (skill) => <span className="text-nowrap">{skill.name}</span>,
          },
          {
            id: 'status',
            header: t('common.table.status'),
            render: (skill) => {
              const isActive = skill.status === 'A' || skill.status === 'ACTIVE';
              return (
                <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
                  {isActive ? t('common.status.active') : t('common.status.inactive')}
                </span>
              );
            },
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (skill) => (
              <span className="badge badge-outline">{formatDateTimeVi(skill.createdAt || '')}</span>
            ),
          },
          {
            id: 'createdBy',
            header: t('common.table.createdBy'),
            render: (skill) => <span className="text-nowrap">{skill.createdBy || '-'}</span>,
          },
          {
            id: 'modifiedAt',
            header: t('common.table.modifiedAt'),
            sortable: true,
            render: (skill) =>
              skill.modifiedAt && skill.modifiedAt !== skill.createdAt ? (
                <span className="badge badge-outline">
                  {formatDateTimeVi(skill.modifiedAt || '')}
                </span>
              ) : (
                '-'
              ),
          },
          {
            id: 'modifiedBy',
            header: t('common.table.modifiedBy'),
            render: (skill) =>
              skill.modifiedAt && skill.modifiedAt !== skill.createdAt ? skill.modifiedBy : '-',
          },
        ]}
        actionColumnRender={(skill) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(skill);
              }}
              className="btn btn-outline btn-sm"
              title={t('common.action.edit')}
            >
              <Edit2 size={14} /> {t('common.action.edit')}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!skill.id) return;
                handleDelete(skill.id, skill.name || '');
              }}
              className="btn btn-danger btn-sm"
              title={t('common.action.delete')}
            >
              <Trash2 size={14} /> {t('common.action.delete')}
            </button>
          </div>
        )}
        pagination={{
          page,
          size,
          totalPages,
          totalElements,
          setPage,
          setSize,
          show: totalElements > 0,
        }}
      />
    </AdminLayout>
  );
};

export default SkillManagementPage;
