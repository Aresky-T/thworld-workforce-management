import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import Modal from '@/components/common/Modal';
import { formatDateTime } from '@/utils/dateHelper';
import { useTranslation } from 'react-i18next';
import AdminLayout from '@/layouts/AdminLayout';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

interface SelectedSkillRow {
  code: string;
  mandatory: boolean;
}

export const PositionManagementPage = () => {
  const { t } = useTranslation();
  // Filters & Pagination state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([{ colId: 'createdAt', direction: 'desc' }]);

  // Active query parameters
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');

  // Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);

  // Form input states
  const [posCode, setPosCode] = useState('');
  const [posName, setPosName] = useState('');
  const [posDesc, setPosDesc] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<SelectedSkillRow[]>([]);

  // Query: Fetch positions list
  const { data: positionsRes, isLoading } = useQuery({
    queryKey: ['positionsManagerList', page, size, sorts, filterCode, filterName],
    queryFn: () =>
      api.common.getAllPositionsWithFilter(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
  });

  const positionsData = positionsRes?.data?.data;
  const positionsList = positionsData?.content || [];
  const totalPages = positionsData?.totalPages || 0;
  const totalElements = positionsData?.totalElements || 0;

  // Query: Fetch all skills for dropdown selection
  const { data: allSkillsRes } = useQuery({
    queryKey: ['allActiveSkillsDropdown'],
    queryFn: () => api.common.getAllSkillsWithFilter({ status: 'A' }, { page: 0, size: 1000 }),
  });
  const activeSkillsList = allSkillsRes?.data?.data?.content || [];

  const handleOpenEdit = async (position: any) => {
    setIsOpen(true);
    setIsDetailLoading(true);
    setPosCode(position.code || '');
    setPosName(position.name || '');
    setPosDesc(position.description || '');
    setSelectedSkills([]);

    try {
      const res = await api.common.getPositionById(position.id);
      const detail = res.data?.data;
      if (detail && detail.skills) {
        setSelectedSkills(
          detail.skills.map((s: any) => ({
            code: s.code || '',
            mandatory: s.mandatory || false,
          }))
        );
      }
    } catch {
      toast.error(t('manager.positions.loadSkillsError'));
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setSelectedSkills([]);
  };

  // Skill row modifiers
  const handleSkillCodeChange = (index: number, code: string) => {
    const next = [...selectedSkills];
    next[index].code = code;
    setSelectedSkills(next);
  };

  const handleSkillMandatoryChange = (index: number, mandatory: boolean) => {
    const next = [...selectedSkills];
    next[index].mandatory = mandatory;
    setSelectedSkills(next);
  };

  return (
    <AdminLayout
      title={t('manager.positions.title')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'code',
              label: t('manager.positions.code'),
              placeholder: t('manager.positions.placeholderCode'),
            },
            {
              name: 'name',
              label: t('manager.positions.name'),
              placeholder: t('manager.positions.placeholderName'),
            },
          ]}
          initialValues={{
            code: filterCode,
            name: filterName,
          }}
          onSearch={(filters) => {
            setFilterCode(filters.code || '');
            setFilterName(filters.name || '');
            setPage(0);
          }}
          showReset
          onReset={() => {
            setFilterCode('');
            setFilterName('');
            setPage(0);
          }}
        />
      }
      modal={
        <Modal
          isOpen={isOpen}
          onClose={handleClose}
          title={t('manager.positions.detailTitle', { name: posName })}
          size="md"
          readOnly={true}
          closeOnOverlayClick={true}
        >
          {isDetailLoading ? (
            <div className="text-center py-5 text-muted">
              {t('manager.positions.detailLoading')}
            </div>
          ) : (
            <form onSubmit={(e) => e.preventDefault()}>
              <fieldset
                disabled
                className="d-flex flex-column gap-3"
                style={{ border: 'none', padding: 0, margin: 0 }}
              >
                <div className="form-item">
                  <label htmlFor="posFormCode">{t('manager.positions.code')}</label>
                  <input
                    type="text"
                    id="posFormCode"
                    required
                    placeholder={t('manager.positions.exampleCode')}
                    value={posCode}
                    onChange={(e) => setPosCode(e.target.value)}
                  />
                </div>

                <div className="form-item">
                  <label htmlFor="posFormName">{t('manager.positions.name')}</label>
                  <input
                    type="text"
                    id="posFormName"
                    required
                    placeholder={t('manager.positions.exampleName')}
                    value={posName}
                    onChange={(e) => setPosName(e.target.value)}
                  />
                </div>

                <div className="form-item">
                  <label htmlFor="posFormDesc">{t('manager.positions.desc')}</label>
                  <textarea
                    id="posFormDesc"
                    rows={2}
                    placeholder={t('manager.positions.placeholderDesc')}
                    value={posDesc}
                    onChange={(e) => setPosDesc(e.target.value)}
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

                {/* Required Skills list */}
                <div className="skill-selection-section mt-4">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <label className="fw-semibold">{t('manager.positions.requiredSkills')}</label>
                  </div>

                  <div
                    className="d-flex flex-column gap-2 max-height-container"
                    style={{ maxHeight: '200px', overflowY: 'auto' }}
                  >
                    {selectedSkills.length === 0 ? (
                      <p className="text-muted text-sm text-center my-2">
                        {t('manager.positions.noSkills')}
                      </p>
                    ) : (
                      selectedSkills.map((row, index) => (
                        <div
                          key={index}
                          className="d-flex align-items-center gap-2"
                          style={{
                            background: 'rgba(255,255,255,0.02)',
                            padding: '6px',
                            borderRadius: '8px',
                            border: '1px solid var(--surface-border)',
                          }}
                        >
                          <select
                            required
                            className="form-control mb-0 py-1"
                            style={{ flex: 2, height: 'auto' }}
                            value={row.code}
                            onChange={(e) => handleSkillCodeChange(index, e.target.value)}
                          >
                            <option value="">{t('manager.positions.selectSkill')}</option>
                            {activeSkillsList.map((skill: any) => (
                              <option key={skill.id} value={skill.code}>
                                {skill.code} - {skill.name}
                              </option>
                            ))}
                          </select>

                          <label
                            className="d-flex align-items-center gap-1 mb-0"
                            style={{ cursor: 'pointer', fontSize: '0.85rem' }}
                          >
                            <input
                              type="checkbox"
                              checked={row.mandatory}
                              onChange={(e) => handleSkillMandatoryChange(index, e.target.checked)}
                              style={{ width: '16px', height: '16px', margin: 0 }}
                            />
                            <span>{t('manager.positions.mandatory')}</span>
                          </label>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </fieldset>
            </form>
          )}
        </Modal>
      }
    >
      <DataGrid
        rows={positionsList}
        loading={isLoading}
        showIndexColumn
        showActionColumn
        actionColumnHeader={t('common.table.actions')}
        emptyDataText={t('manager.positions.empty')}
        loadingText={t('manager.positions.loading')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('manager.positions.code'),
            sortable: true,
            render: (pos: any) => (
              <code>
                <strong>{pos.code}</strong>
              </code>
            ),
          },
          {
            id: 'name',
            header: t('manager.positions.name'),
            sortable: true,
            render: (pos: any) => (
              <strong className="d-flex text-nowrap align-items-center gap-3">{pos.name}</strong>
            ),
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (pos: any) => (
              <span className="badge badge-outline">{formatDateTime(pos.createdAt || '')}</span>
            ),
          },
        ]}
        actionColumnRender={(pos: any) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(pos);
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

export default PositionManagementPage;
