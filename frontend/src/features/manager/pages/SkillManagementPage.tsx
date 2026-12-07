import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import Modal from '@/components/common/Modal';
import { formatDateTime } from '@/utils/dateHelper';
import { useTranslation } from 'react-i18next';
import AdminLayout from '@/layouts/AdminLayout';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const SkillManagementPage = () => {
  const { t } = useTranslation();
  // Filters & Pagination state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([{ colId: 'createdAt', direction: 'desc' }]);

  // Active query parameters
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [isOpen, setIsOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<any>(null);

  // Form input states
  const [skillCode, setSkillCode] = useState('');
  const [skillName, setSkillName] = useState('');
  const [skillDesc, setSkillDesc] = useState('');
  const [skillStatus, setSkillStatus] = useState<'A' | 'D'>('A');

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

  // Action handlers
  const handleOpenEdit = (skill: any) => {
    setEditingSkill(skill);
    setSkillCode(skill.code || '');
    setSkillName(skill.name || '');
    setSkillDesc(skill.description || '');
    setSkillStatus(skill.status || 'A');
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setEditingSkill(null);
  };

  return (
    <AdminLayout
      title={t('manager.skills.title')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'code',
              label: t('manager.skills.code'),
              placeholder: t('manager.skills.placeholderCode'),
            },
            {
              name: 'name',
              label: t('manager.skills.name'),
              placeholder: t('manager.skills.placeholderName'),
            },
            {
              name: 'status',
              label: t('manager.skills.status'),
              type: 'select',
              options: [
                { label: t('common.status.all'), value: '' },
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
        <Modal
          isOpen={isOpen}
          onClose={handleClose}
          title={t('manager.skills.detailTitle', { name: skillName })}
          size="md"
          readOnly={true}
          closeOnOverlayClick={true}
        >
          <form onSubmit={(e) => e.preventDefault()}>
            <fieldset
              disabled
              className="d-flex flex-column gap-3"
              style={{ border: 'none', padding: 0, margin: 0 }}
            >
              <div className="form-item">
                <label htmlFor="skillFormCode">{t('manager.skills.code')}</label>
                <input
                  type="text"
                  id="skillFormCode"
                  required
                  placeholder="Ví dụ: SKILL_SECURITY"
                  pattern="^[a-zA-Z0-9_]+$"
                  value={skillCode}
                  onChange={(e) => setSkillCode(e.target.value)}
                />
              </div>

              <div className="form-item">
                <label htmlFor="skillFormName">{t('manager.skills.name')}</label>
                <input
                  type="text"
                  id="skillFormName"
                  required
                  placeholder="Ví dụ: Bảo vệ an ninh"
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                />
              </div>

              <div className="form-item">
                <label htmlFor="skillFormDesc">{t('manager.skills.descriptionLabel')}</label>
                <textarea
                  id="skillFormDesc"
                  rows={3}
                  placeholder={t('manager.skills.desc')}
                  value={skillDesc}
                  onChange={(e) => setSkillDesc(e.target.value)}
                  className="form-control"
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '8px',
                    border: '1px solid var(--surface-border)',
                    background: 'rgba(255,255,255,0.03)',
                    color: 'var(--text-main)',
                  }}
                />
              </div>

              {editingSkill && (
                <div className="form-item">
                  <label htmlFor="skillFormStatus">{t('manager.skills.status')}</label>
                  <select
                    id="skillFormStatus"
                    className="form-control"
                    value={skillStatus}
                    onChange={(e) => setSkillStatus(e.target.value as 'A' | 'D')}
                  >
                    <option value="A">{t('common.status.active')}</option>
                    <option value="D">{t('common.status.inactive')}</option>
                  </select>
                </div>
              )}
            </fieldset>
          </form>
        </Modal>
      }
    >
      <DataGrid
        rows={skillsList}
        loading={isLoading}
        showIndexColumn
        showActionColumn
        actionColumnHeader={t('common.table.actions')}
        emptyDataText={t('manager.skills.empty')}
        loadingText={t('manager.skills.loading')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('manager.skills.code'),
            sortable: true,
            render: (skill: any) => (
              <code>
                <strong>{skill.code}</strong>
              </code>
            ),
          },
          {
            id: 'name',
            header: t('manager.skills.name'),
            sortable: true,
            render: (skill: any) => (
              <strong className="d-flex text-nowrap align-items-center gap-3">{skill.name}</strong>
            ),
          },
          {
            id: 'status',
            header: t('manager.skills.status'),
            sortable: true,
            render: (skill: any) => {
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
            render: (skill: any) => (
              <span className="badge badge-outline">{formatDateTime(skill.createdAt || '')}</span>
            ),
          },
        ]}
        actionColumnRender={(skill: any) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(skill);
              }}
              className="btn btn-outline btn-sm"
              title={t('common.action.view')}
            >
              {t('common.action.view')}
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
