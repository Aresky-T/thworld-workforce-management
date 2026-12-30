import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import Pagination from './Pagination';
import type { SortItem } from '@/types/api.types';

export type ColumnDef<T> = {
  id: string;
  header: React.ReactNode;
  render: (row: T, index: number) => React.ReactNode; // Trích xuất nội dung hiển thị cho từng hàng
  field?: keyof T; // Thuộc tính trong row nếu không dùng hàm accessor
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string | number;
  className?: string;
};

export type PaginationConfig = {
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  setSize: React.Dispatch<React.SetStateAction<number>>;
  sizeOptions?: number[];
  show?: boolean;
};

type DataGridProps<T> = {
  columns: ColumnDef<T>[];
  rows: T[];
  loading?: boolean;
  /** Lấy key duy nhất cho thẻ <tr> */
  rowKey?: (row: T, index: number) => string | number;
  /** Hiển thị tiêu đề lưới */
  showTitle?: boolean;
  /** Text tiêu đề lưới */
  title?: string;
  /** Icon tiêu đề lưới */
  titleIcon?: React.ReactNode;
  /** Hiển thị cột số thứ tự (mặc định: true) */
  showIndexColumn?: boolean;
  /** Tiêu đề cột số thứ tự */
  indexColumnHeader?: React.ReactNode;
  /** Thông điệp khi không có dữ liệu */
  emptyDataText?: React.ReactNode;
  /** Thông điệp khi đang tải */
  loadingText?: React.ReactNode;
  /** Cho phép hiển thị cột thao tác, mặc định là false */
  showActionColumn?: boolean;
  freezeActionColumn?: boolean;
  /** Render cột thao tác cuối bảng (Sửa, Xoá...) */
  actionColumnRender?: (row: T, index: number) => React.ReactNode;
  /** Tiêu đề cột thao tác cuối bảng */
  actionColumnHeader?: React.ReactNode;
  /** Cho phép sắp xếp nhiều cột */
  multiSort?: boolean;
  /** Khai báo các cột có thể được sắp xếp */
  sorts?: SortItem[];
  /** Callback khi thực hiện sort trên cột thuộc sorts */
  onSort?: (sorts: SortItem[]) => void;
  /** Callback click vào row */
  onRowClick?: (row: any) => void;
  /** Cấu hình phân trang (nếu có, tự động render Pagination ở đáy) */
  pagination?: PaginationConfig;
  /** Giới hạn chiều cao vùng cuộn của bảng (mặc định tự động co giãn theo viewport) */
  maxHeight?: string | number;
  className?: string;
  style?: React.CSSProperties;
};

const DataGrid = <T extends Record<string, any>>({
  columns,
  rows,
  loading = false,
  rowKey,
  emptyDataText,
  loadingText,
  showTitle = false,
  titleIcon,
  title,
  showIndexColumn = true,
  indexColumnHeader,
  showActionColumn = false,
  freezeActionColumn = true,
  actionColumnRender,
  actionColumnHeader,
  multiSort,
  sorts = [],
  onSort,
  onRowClick,
  pagination,
  maxHeight,
  className = '',
  style,
}: DataGridProps<T>) => {
  const { t } = useTranslation();
  const currentPage = pagination?.page ?? 0;
  const currentPageSize = pagination?.size || 10;

  // Tính tổng số cột để làm colSpan (bao gồm cột STT, cột action nếu có)
  const totalColSpan = columns.length + (showIndexColumn ? 1 : 0) + (showActionColumn ? 1 : 0);

  const handleHeaderClick = (col: ColumnDef<T>) => {
    if (!col.sortable || !onSort) return;
    const existingIndex = sorts.findIndex((s) => s.colId === col.id);
    const existingSort = sorts[existingIndex];

    let newSorts: SortItem[];
    if (multiSort) {
      newSorts = [...sorts];
      if (!existingSort) {
        newSorts.push({ colId: col.id, direction: 'asc' });
      } else if (existingSort.direction === 'asc') {
        newSorts[existingIndex] = { colId: col.id, direction: 'desc' };
      } else {
        newSorts.splice(existingIndex, 1);
      }
    } else {
      // Chế độ Single-Sort mặc định
      if (!existingSort) {
        newSorts = [{ colId: col.id, direction: 'asc' }];
      } else if (existingSort.direction === 'asc') {
        newSorts = [{ colId: col.id, direction: 'desc' }];
      } else {
        newSorts = []; // huỷ sort
      }
    }

    // const nextDir = sortColumn === col.id && sortDirection === 'asc' ? 'desc' : 'asc';
    // onSort(col.id, nextDir);
    onSort(newSorts);
  };

  const renderSortIndicator = (colId: string) => {
    const sortIndex = sorts.findIndex((s) => s.colId === colId);
    const sortItem = sorts[sortIndex];

    if (!sortItem) {
      return <ArrowUpDown size={14} className="text-muted ms-1" style={{ opacity: 0.4 }} />;
    }

    return (
      <span className="d-inline-flex align-items-center ms-1">
        {sortItem.direction === 'asc' ? (
          <ArrowUp size={14} className="text-primary" />
        ) : (
          <ArrowDown size={14} className="text-primary" />
        )}
        {/* Nếu đang sort > 1 cột, hiển thị badge thứ tự ưu tiên (1, 2, 3...) */}
        {sorts.length > 1 && (
          <span
            className="badge badge-primary"
            style={{
              fontSize: '0.65rem',
              padding: '1px 4px',
              marginLeft: '2px',
              borderRadius: '8px',
              lineHeight: 1,
            }}
          >
            {sortIndex + 1}
          </span>
        )}
      </span>
    );
  };

  return (
    <div className={`glass-panel ${className}`} style={style}>
      {showTitle && (
        <h4
          className="mb-3 d-flex align-items-center gap-2"
          style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary-text)' }}
        >
          {titleIcon as React.ReactNode} {title}
        </h4>
      )}
      <div
        className="table-container data-grid-scroll-container"
        style={maxHeight !== undefined ? { maxHeight } : undefined}
      >
        <table className="data-table">
          <thead>
            <tr>
              {showIndexColumn && (
                <th style={{ width: '60px', textAlign: 'center' }}>
                  {indexColumnHeader || t('common.table.index', '#')}
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.id}
                  className={`${col.className || ''} ${col.sortable ? 'sortable' : ''}`}
                  style={{
                    width: col.width,
                    textAlign: col.align,
                    cursor: col.sortable ? 'pointer' : 'default',
                    userSelect: 'none',
                  }}
                  onClick={() => handleHeaderClick(col)}
                >
                  <span className="d-inline-flex align-items-center">
                    {col.header}
                    {col.sortable && renderSortIndicator(col.id)}
                  </span>
                </th>
              ))}
              {showActionColumn && (
                <th
                  style={{ textAlign: 'center', width: '120px' }}
                  className={freezeActionColumn ? 'sticky-col sticky-right' : ''}
                >
                  {actionColumnHeader || t('common.table.actions', 'Thao tác')}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={totalColSpan}
                  style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}
                >
                  {loadingText || t('common.loading', 'Đang tải dữ liệu...')}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={totalColSpan}
                  className="empty-state"
                  style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}
                >
                  {emptyDataText || t('common.table.noDataFound', 'Không có dữ liệu')}
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => {
                const key = rowKey ? rowKey(row, idx) : (row.id ?? idx);
                return (
                  <tr
                    key={key}
                    onClick={() => onRowClick?.(row)}
                    style={{ cursor: onRowClick ? 'pointer' : 'default' }}
                  >
                    {/* Cột Số thứ tự */}
                    {showIndexColumn && (
                      <td style={{ textAlign: 'center' }}>
                        {currentPage * currentPageSize + idx + 1}
                      </td>
                    )}
                    {/* Dữ liệu từng cột */}
                    {columns.map((col) => (
                      <td key={col.id} style={{ textAlign: col.align || 'left' }}>
                        {col.render
                          ? col.render(row, idx)
                          : col.field
                            ? (row[col.field] as React.ReactNode)
                            : null}
                      </td>
                    ))}
                    {showActionColumn && (
                      <td className={freezeActionColumn ? 'sticky-col sticky-right' : ''}>
                        {actionColumnRender?.(row, idx)}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && (
        <Pagination
          show={pagination.show}
          page={pagination.page}
          size={pagination.size}
          totalPages={pagination.totalPages}
          totalElements={pagination.totalElements}
          sizeOptions={pagination.sizeOptions}
          setPage={pagination.setPage}
          setSize={pagination.setSize}
        />
      )}
    </div>
  );
};

export default DataGrid;
