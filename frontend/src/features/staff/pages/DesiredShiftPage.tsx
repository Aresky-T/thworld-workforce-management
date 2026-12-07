import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import { formatDateVi, formatDateTimeVi, getApproveStatusLabelAndClass } from '@/utils/dateHelper';
import { Eye } from 'lucide-react';
import type { DesiredShiftResponse } from '@/types/schedule.types';
import { useStaffStore } from '@/store/useStaffStore';
import DesiredShiftRequestDetailsModal from '../components/desired/DesiredShiftRequestDetailsModal';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import AdminLayout from '@/layouts/AdminLayout';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const DesiredShiftPage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'vi' ? 'vi-VN' : 'en-US';
  const { id: staffId, branchId } = useStaffStore();

  // Table pagination & filters state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([{ colId: 'createdAt', direction: 'desc' }]);

  // Active filters trigger query
  const [filterShiftId, setFilterShiftId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  // Modals state
  const [isOpenDetails, setIsOpenDetails] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);

  // Fetch shifts for dropdowns
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', branchId],
    queryFn: () =>
      api.common.getAllShiftsWithFilter(
        { branchId: branchId, status: 'A' },
        { page: 0, size: 100 }
      ),
    enabled: !!branchId,
  });
  const shiftsCache = useMemo(() => shiftsRes?.data?.data?.content || [], [shiftsRes]);
  const shiftByIdMap = useMemo(() => new Map(shiftsCache.map((s) => [s.id, s])), [shiftsCache]);

  // Fetch desired shift requests
  const { data: desiredRes, isLoading } = useQuery({
    queryKey: [
      'staffDesiredPaginated',
      staffId,
      page,
      size,
      sorts,
      filterShiftId,
      filterStatus,
      filterDateFrom,
      filterDateTo,
    ],
    queryFn: () =>
      api.schedule.getDesiredShiftsForStaff(
        staffId || '',
        {
          shiftId: filterShiftId || undefined,
          approveStatus: filterStatus || undefined,
          workDateFrom: filterDateFrom || undefined,
          workDateTo: filterDateTo || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
    enabled: !!staffId,
  });
  const desiredShifts = desiredRes?.data?.data?.content || [];
  const pageData = desiredRes?.data?.data?.page || { totalPages: 1, totalElements: 0 };

  // Handlers
  const handleOpenCreate = () => {
    setSelectedRequest(null);
    setIsOpenDetails(true);
  };

  const handleSearch = (filters: {
    shiftId: string;
    workDateFrom: string;
    workDateTo: string;
    approveStatus: string;
  }) => {
    setFilterShiftId(filters.shiftId);
    setFilterDateFrom(filters.workDateFrom);
    setFilterDateTo(filters.workDateTo);
    setFilterStatus(filters.approveStatus);
    setPage(0);
  };

  const getShiftName = (req: DesiredShiftResponse) => {
    if (!req.shiftId) return '';
    const shift = shiftByIdMap.get(req.shiftId);
    return shift?.name || '-';
  };

  const getShiftTimeRage = (req: DesiredShiftResponse) => {
    if (!req.shiftId) return '';
    const shift = shiftByIdMap.get(req.shiftId);
    return shift && shift.startTime && shift.endTime
      ? `${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)}`
      : '';
  };

  const getDayOfWeek = (workDate?: string): string => {
    if (!workDate) return '';
    return new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(new Date(workDate));
  };

  return (
    <AdminLayout
      title={t('staff.desired.title')}
      addLabel={t('staff.desired.addNew')}
      onAdd={handleOpenCreate}
      modal={
        <DesiredShiftRequestDetailsModal
          isOpen={isOpenDetails}
          request={selectedRequest}
          shifts={shiftsCache}
          onClose={() => {
            setSelectedRequest(null);
            setIsOpenDetails(false);
          }}
        />
      }
      filter={
        <FilterPanel
          fields={[
            {
              type: 'select',
              name: 'shiftId',
              label: t('staff.desired.filterShift'),
              options: [
                { label: t('staff.desired.allShifts'), value: '' },
                ...shiftsCache.map((shift) => ({
                  label: shift.name,
                  value: shift.id,
                })),
              ],
            },
            {
              type: 'date',
              name: 'workDateFrom',
              label: t('staff.desired.from'),
            },
            {
              type: 'date',
              name: 'workDateTo',
              label: t('staff.desired.to'),
            },
            {
              type: 'select',
              name: 'approveStatus',
              label: t('staff.desired.filterStatus'),
              options: [
                { label: t('staff.desired.allStatuses'), value: '' },
                { label: t('common.approveStatus.PENDING'), value: 'PENDING' },
                { label: t('common.approveStatus.APPROVED'), value: 'APPROVED' },
                { label: t('common.approveStatus.REJECTED'), value: 'REJECTED' },
              ],
            },
          ]}
          initialValues={{
            shiftId: '',
            workDateFrom: '',
            workDateTo: '',
            approveStatus: '',
          }}
          onSearch={handleSearch}
          showReset
          onReset={() =>
            handleSearch({
              shiftId: '',
              workDateFrom: '',
              workDateTo: '',
              approveStatus: '',
            })
          }
        />
      }
    >
      {/* List content */}
      <DataGrid
        rows={desiredShifts}
        loading={isLoading}
        loadingText={t('staff.desired.loading')}
        emptyDataText={t('staff.desired.empty')}
        showActionColumn
        multiSort
        sorts={sorts}
        onSort={setSorts}
        columns={[
          {
            id: 'workDate',
            header: t('staff.desired.table.workDate'),
            sortable: true,
            render: (req: DesiredShiftResponse) => {
              if (!req.workDate) return '-';
              return (
                <div>
                  <strong>{formatDateVi(req.workDate)}</strong>
                  <div className="text-muted text-xs">{getDayOfWeek(req.workDate)}</div>
                </div>
              );
            },
          },
          {
            id: 'shiftId',
            header: t('staff.desired.table.shift'),
            sortable: true,
            render: (req: DesiredShiftResponse) => (
              <div>
                <strong className="text-nowrap">{getShiftName(req)}</strong>
                <div className="text-muted text-xs">{getShiftTimeRage(req)}</div>
              </div>
            ),
          },
          {
            id: 'reason',
            header: t('staff.desired.table.reason'),
            render: (req: DesiredShiftResponse) => (
              <p
                style={{
                  maxWidth: '200px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={req.reason || ''}
              >
                <span>{req.reason || '-'}</span>
              </p>
            ),
          },
          {
            id: 'approveStatus',
            header: t('staff.desired.table.status'),
            sortable: true,
            render: (req: DesiredShiftResponse) => {
              const { text: statusText, badgeClass } = getApproveStatusLabelAndClass(
                req.approveStatus
              );
              return <span className={`badge ${badgeClass}`}>{statusText}</span>;
            },
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (req: DesiredShiftResponse) => (
              <span className="badge badge-outline">{formatDateTimeVi(req.createdAt || '')}</span>
            ),
          },
          {
            id: 'approvedAt',
            header: t('common.table.approvedAt'),
            sortable: true,
            render: (req: DesiredShiftResponse) =>
              req.approvedAt ? (
                <span className="badge badge-outline">{formatDateTimeVi(req.approvedAt)}</span>
              ) : (
                '-'
              ),
          },
          {
            id: 'approvedBy',
            header: t('common.table.approvedBy'),
            sortable: true,
            render: (req: DesiredShiftResponse) =>
              req.approvedBy ? <span>{req.approvedBy}</span> : '-',
          },
        ]}
        actionColumnRender={(req) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => {
                setSelectedRequest(req);
                setIsOpenDetails(true);
              }}
              className="btn btn-outline btn-sm text-nowrap"
              title={t('common.action.view') || ''}
            >
              <Eye size={12} /> {t('common.action.view')}
            </button>
          </div>
        )}
        pagination={{
          show: pageData.totalElements > 0,
          page,
          setPage,
          size,
          setSize,
          totalPages: pageData.totalPages,
          totalElements: pageData.totalElements,
        }}
      />
    </AdminLayout>
  );
};

export default DesiredShiftPage;
