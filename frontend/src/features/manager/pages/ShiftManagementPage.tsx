import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import Modal from '@/components/common/Modal';
import { formatDateTime } from '@/utils/dateHelper';
import { useTranslation } from 'react-i18next';
import { useStaffStore } from '@/store/useStaffStore';
import AdminLayout from '@/layouts/AdminLayout';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const ShiftManagementPage = () => {
  const { t } = useTranslation();
  const branchId = useStaffStore().branchId;

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([{ colId: 'createdAt', direction: 'desc' }]);

  // Actual search query states
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterShiftType, setFilterShiftType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('08:00:00');
  const [endTime, setEndTime] = useState('17:00:00');
  const [durationHours, setDurationHours] = useState<number>(8);
  const [breakMinutes, setBreakMinutes] = useState<number>(60);
  const [colorCode, setColorCode] = useState('#3b82f6');
  const [status, setStatus] = useState<'A' | 'D'>('A');

  // Fetch shifts list for active branch
  const { data: shiftsRes, isLoading } = useQuery({
    queryKey: [
      'branchShiftsManager',
      branchId,
      page,
      size,
      sorts,
      filterCode,
      filterName,
      filterShiftType,
      filterStatus,
    ],
    queryFn: () =>
      api.common.getAllShiftsWithFilter(
        {
          branchId: branchId,
          code: filterCode || undefined,
          name: filterName || undefined,
          shiftType: filterShiftType || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
    enabled: !!branchId,
  });
  const shiftsResData = shiftsRes?.data?.data;
  const shifts = shiftsResData?.content || [];
  const pageData = {
    totalPages: shiftsResData?.totalPages || 1,
    totalElements: shiftsResData?.totalElements || 0,
  };

  const handleOpenEdit = (shift: any) => {
    setCode(shift.code || '');
    setName(shift.name || '');
    setStartTime(shift.startTime || '08:00:00');
    setEndTime(shift.endTime || '17:00:00');
    setDurationHours(shift.durationHours || 8);
    setBreakMinutes(shift.breakMinutes || 60);
    setColorCode(shift.colorCode || '#3b82f6');
    setStatus(shift.status || 'A');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const renderShiftType = (type: string) => {
    const key = `manager.shifts.typeOption.${type}`;
    if (t(key) !== key) {
      return <span className="badge badge-outline">{t(key)}</span>;
    }
    return <span className="badge badge-outline">{type}</span>;
  };

  return (
    <AdminLayout
      title={t('manager.shifts.title')}
      filter={
        <FilterPanel
          fields={[
            {
              name: 'code',
              label: t('manager.shifts.code'),
              placeholder: t('manager.shifts.placeholderCode'),
            },
            {
              name: 'name',
              label: t('manager.shifts.name'),
              placeholder: t('manager.shifts.placeholderName'),
            },
            {
              name: 'shiftType',
              label: t('manager.shifts.shiftType'),
              type: 'select',
              options: [
                { label: t('manager.shifts.allTypes'), value: '' },
                { label: t('manager.shifts.typeOption.MORNING'), value: 'MORNING' },
                { label: t('manager.shifts.typeOption.AFTERNOON'), value: 'AFTERNOON' },
                { label: t('manager.shifts.typeOption.NIGHT'), value: 'NIGHT' },
              ],
            },
            {
              name: 'status',
              label: t('common.table.status'),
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
            shiftType: filterShiftType,
            status: filterStatus,
          }}
          onSearch={(filters) => {
            setFilterCode(filters.code || '');
            setFilterName(filters.name || '');
            setFilterShiftType(filters.shiftType || '');
            setFilterStatus(filters.status || '');
            setPage(0);
          }}
          showReset
          onReset={() => {
            setFilterCode('');
            setFilterName('');
            setFilterShiftType('');
            setFilterStatus('');
            setPage(0);
          }}
        />
      }
      modal={
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={t('manager.shifts.detailTitle', { name })}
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
                <label>{t('manager.shifts.code')}</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder={t('manager.shifts.placeholderCode')}
                />
              </div>

              <div className="form-item">
                <label>{t('manager.shifts.name')}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('manager.shifts.placeholderName')}
                />
              </div>

              <div className="form-row">
                <div className="form-item">
                  <label>{t('manager.shifts.startTime')}</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
                <div className="form-item">
                  <label>{t('manager.shifts.endTime')}</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-item">
                  <label>{t('manager.shifts.duration')}</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={durationHours}
                    onChange={(e) => setDurationHours(Number(e.target.value))}
                  />
                </div>
                <div className="form-item">
                  <label>{t('manager.shifts.breakTime')}</label>
                  <input
                    type="number"
                    required
                    value={breakMinutes}
                    onChange={(e) => setBreakMinutes(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-item">
                  <label>{t('manager.shifts.color')}</label>
                  <input
                    type="color"
                    value={colorCode}
                    onChange={(e) => setColorCode(e.target.value)}
                    style={{ height: '38px', padding: '2px', cursor: 'pointer' }}
                  />
                </div>
                <div className="form-item">
                  <label>{t('common.table.status')}</label>
                  <select
                    className="form-control"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                  >
                    <option value="A">{t('common.status.active')}</option>
                    <option value="D">{t('common.status.inactive')}</option>
                  </select>
                </div>
              </div>
            </fieldset>
          </form>
        </Modal>
      }
    >
      <DataGrid
        rows={shifts}
        loading={isLoading}
        showIndexColumn
        showActionColumn
        actionColumnHeader={t('common.table.actions')}
        emptyDataText={t('manager.shifts.empty')}
        loadingText={t('manager.shifts.loading')}
        multiSort
        sorts={sorts}
        onSort={setSorts}
        onRowClick={handleOpenEdit}
        columns={[
          {
            id: 'code',
            header: t('manager.shifts.code'),
            sortable: true,
            render: (shift: any) => (
              <code>
                <strong>{shift.code}</strong>
              </code>
            ),
          },
          {
            id: 'name',
            header: t('manager.shifts.name'),
            sortable: true,
            render: (shift: any) => (
              <strong className="d-flex text-nowrap align-items-center gap-3">{shift.name}</strong>
            ),
          },
          {
            id: 'time',
            header: t('manager.shifts.time'),
            render: (shift: any) => (
              <span className="badge badge-primary">
                <strong>
                  {shift.startTime?.slice(0, 5)} - {shift.endTime?.slice(0, 5)}
                </strong>
              </span>
            ),
          },
          {
            id: 'durationHours',
            header: t('manager.shifts.duration'),
            sortable: true,
            render: (shift: any) => t('manager.shifts.hours', { count: shift.durationHours }),
          },
          {
            id: 'breakMinutes',
            header: t('manager.shifts.breakTime'),
            sortable: true,
            render: (shift: any) => t('manager.shifts.minutes', { count: shift.breakMinutes }),
          },
          {
            id: 'shiftType',
            header: t('manager.shifts.shiftType'),
            sortable: true,
            render: (shift: any) => <small>{renderShiftType(shift.shiftType || '')}</small>,
          },
          {
            id: 'status',
            header: t('common.table.status'),
            sortable: true,
            render: (shift: any) => {
              const isActive = shift.status === 'A';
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
            render: (shift: any) => (
              <span className="badge badge-outline">{formatDateTime(shift.createdAt || '')}</span>
            ),
          },
        ]}
        actionColumnRender={(shift: any) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(shift);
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
          totalPages: pageData.totalPages,
          totalElements: pageData.totalElements,
          setPage,
          setSize,
          show: pageData.totalElements > 0,
        }}
      />
    </AdminLayout>
  );
};

export default ShiftManagementPage;
