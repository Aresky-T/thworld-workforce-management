import Pagination from '@/components/common/Pagination';
import type { BranchResponse } from '@/types/common.types';
import { Edit2, Trash2 } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';

type BranchGridProps = {
  isLoading: boolean;
  data: BranchResponse[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  setSize: React.Dispatch<React.SetStateAction<number>>;
  onEdit: (branch: BranchResponse) => void;
  onDelete: (branch: BranchResponse) => void;
};

const BranchGrid: React.FC<BranchGridProps> = ({
  isLoading,
  data,
  page,
  size,
  totalElements,
  totalPages,
  setSize,
  setPage,
  onEdit,
  onDelete,
}) => {
  const { t } = useTranslation();

  return (
    <div className="glass-panel">
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('common.table.index')}</th>
              <th>{t('admin.branch.codeTable')}</th>
              <th>{t('admin.branch.nameTable')}</th>
              <th>{t('admin.branch.levelTable')}</th>
              <th>{t('admin.branch.locationTable')}</th>
              <th>{t('common.table.status')}</th>
              <th>{t('common.table.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td
                  colSpan={7}
                  style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                >
                  {t('admin.branch.loadingBranches')}
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="empty-state"
                  style={{ textAlign: 'center', padding: '2rem' }}
                >
                  {t('admin.branch.noBranchesFound')}
                </td>
              </tr>
            ) : (
              data.map((b: any, index: number) => {
                const isActive = b.status === 'A';
                return (
                  <tr key={b.id}>
                    <td>{page * size + index + 1}</td>
                    <td>
                      <code>
                        <strong>{b.code}</strong>
                      </code>
                    </td>
                    <td>
                      <strong className="text-nowrap">{b.name}</strong>
                    </td>
                    <td>
                      <span className="text-nowrap badge badge-primary">
                        {b.level === 'HQT'
                          ? t('admin.branch.level.HQT')
                          : b.level === 'REG'
                            ? t('admin.branch.level.REG')
                            : b.level === 'BRA'
                              ? t('admin.branch.level.BRA')
                              : t('admin.branch.level.DEP')}
                      </span>
                    </td>
                    <td>
                      <span className="text-nowrap text-muted">{b.locationName || '-'}</span>
                    </td>
                    <td>
                      <span className={`badge ${isActive ? 'badge-success' : 'badge-secondary'}`}>
                        {isActive ? t('common.status.active') : t('common.status.inactive')}
                      </span>
                    </td>
                    <td>
                      <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => onEdit(b)}
                          className="btn btn-outline btn-sm"
                          title={t('admin.branch.editTooltip') || ''}
                        >
                          <Edit2 size={12} /> {t('common.action.edit')}
                        </button>
                        <button
                          onClick={() => onDelete(b)}
                          className="btn btn-danger btn-sm"
                          title={t('admin.branch.deleteTooltip') || ''}
                        >
                          <Trash2 size={12} /> {t('common.action.delete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <Pagination
        show={totalElements > 0}
        page={page}
        size={size}
        setPage={setPage}
        setSize={setSize}
        totalPages={totalPages}
        totalElements={totalElements}
      />
    </div>
  );
};

export default BranchGrid;
