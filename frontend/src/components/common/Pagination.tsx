import React from 'react';
import { useTranslation } from 'react-i18next';

type PaginationProps = {
  show?: boolean;
  page: number;
  size?: number;
  totalPages: number;
  totalElements: number;
  sizeOptions?: number[];
  setPage: React.Dispatch<React.SetStateAction<number>>;
  setSize: React.Dispatch<React.SetStateAction<number>>;
  prevText?: string;
  nextText?: string;
  firstText?: string;
  lastText?: string;
};

const Pagination: React.FC<PaginationProps> = ({
  show = true,
  page,
  size = 5,
  totalPages,
  totalElements,
  sizeOptions = [5, 10, 20, 50, 100, 500],
  setPage,
  setSize,
  prevText = '<',
  nextText = '>',
  firstText = '<<',
  lastText = '>>',
}) => {
  const { t } = useTranslation();
  return show ? (
    <div
      className="pagination-bar mt-3 d-flex justify-content-between align-items-center"
      style={{ flexWrap: 'wrap', gap: '1rem' }}
    >
      <div className="pagination-nav" style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
        <button
          onClick={() => setPage(0)}
          disabled={page === 0}
          className="page-btn btn btn-outline btn-sm"
        >
          {firstText}
        </button>
        <button
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={page === 0}
          className="page-btn btn btn-outline btn-sm"
        >
          {prevText}
        </button>
        <span className="page-info" style={{ margin: '0 8px', fontSize: '0.85rem' }}>
          {t('common.pagination.info', { page: page + 1, totalPages, total: totalElements })}
        </span>
        <button
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={page >= totalPages - 1}
          className="page-btn btn btn-outline btn-sm"
        >
          {nextText}
        </button>
        <button
          onClick={() => setPage(totalPages - 1)}
          disabled={page >= totalPages - 1}
          className="page-btn btn btn-outline btn-sm"
        >
          {lastText}
        </button>
      </div>
      <div
        className="pagination-size"
        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
      >
        <span>{t('common.pagination.pageSize')}</span>
        <select
          className="form-control"
          style={{ width: 'auto', padding: '4px 24px 4px 8px', height: 'auto' }}
          value={size}
          onChange={(e) => {
            setSize(Number(e.target.value));
            setPage(0);
          }}
        >
          {sizeOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
    </div>
  ) : (
    <></>
  );
};

export default Pagination;
