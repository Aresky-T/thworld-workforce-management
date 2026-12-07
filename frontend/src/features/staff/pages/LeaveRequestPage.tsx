import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import {
  translateLeaveType,
  translateLeaveKind,
  getApproveStatusLabelAndClass,
  formatDateTimeVi,
} from '@/utils/dateHelper';
// import { showConfirm } from '@/components/common/ConfirmModal';
import { Eye } from 'lucide-react';
import { useStaffStore } from '@/store/useStaffStore';
import LeaveRequestFormModal from '../components/leave/LeaveRequestFormModal';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import AdminLayout from '@/layouts/AdminLayout';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export const LeaveRequestPage = () => {
  const { t } = useTranslation();
  const { id: staffId, branchId } = useStaffStore();

  // Table pagination & filters state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'approvedAt', direction: 'desc' },
    { colId: 'createdAt', direction: 'desc' },
  ]);

  // Active filters trigger query
  const [filterType, setFilterType] = useState('');
  const [filterKind, setFilterKind] = useState('');
  const [filterStart, setFilterStart] = useState('');
  const [filterEnd, setFilterEnd] = useState('');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);

  // Fetch shifts for dropdown
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', branchId],
    queryFn: () =>
      api.common.getAllShiftsWithFilter(
        { branchId: branchId, status: 'A' },
        { page: 0, size: 100 }
      ),
    enabled: !!branchId && isCreateOpen,
  });
  const shiftsCache = useMemo(() => shiftsRes?.data?.data?.content || [], [shiftsRes]);
  const shiftByIdMap = useMemo(() => new Map(shiftsCache.map((s) => [s.id, s])), [shiftsCache]);

  // Fetch paginated leave requests
  const { data: leavesRes, isLoading } = useQuery({
    queryKey: [
      'staffLeavesPaginated',
      staffId,
      page,
      size,
      sorts,
      filterType,
      filterKind,
      filterStart,
      filterEnd,
    ],
    queryFn: () =>
      api.schedule.getLeaveRequestsForStaff(
        staffId || '',
        {
          leaveType: filterType || undefined,
          leaveKind: filterKind || undefined,
          leaveStart: filterStart || undefined,
          leaveEnd: filterEnd || undefined,
        },
        { page, size, sort: buildSortParam(sorts) }
      ),
    enabled: !!staffId,
  });
  const leaveRequests = leavesRes?.data?.data?.content || [];
  const pageData = leavesRes?.data?.data?.page || { totalPages: 1, totalElements: 0 };

  // Event handlers
  const handleOpenCreate = () => {
    setSelectedRequest(null);
    setIsCreateOpen(true);
  };

  const handleSearch = (filters: {
    leaveType: string;
    leaveKind: string;
    leaveStart: string;
    leaveEnd: string;
  }) => {
    setFilterType(filters.leaveType);
    setFilterKind(filters.leaveKind);
    setFilterStart(filters.leaveStart);
    setFilterEnd(filters.leaveEnd);
    setPage(0);
  };

  return (
    <AdminLayout
      title={t('staff.leave.title')}
      addLabel={t('staff.leave.addNew')}
      onAdd={handleOpenCreate}
      modal={
        <LeaveRequestFormModal
          isOpen={isCreateOpen || selectedRequest}
          shifts={shiftsCache}
          request={selectedRequest}
          onClose={() => {
            setIsCreateOpen(false);
            setSelectedRequest(null);
          }}
        />
      }
      filter={
        <FilterPanel
          fields={[
            {
              type: 'select',
              name: 'leaveType',
              label: t('staff.leave.filterType'),
              options: [
                { label: t('staff.leave.allTypes'), value: '' },
                { label: t('common.leaveTypes.ANNUAL_LEAVE'), value: 'ANNUAL_LEAVE' },
                { label: t('common.leaveTypes.SICK_LEAVE'), value: 'SICK_LEAVE' },
                { label: t('common.leaveTypes.PERSONAL'), value: 'PERSONAL' },
                { label: t('common.leaveTypes.UNPAID'), value: 'UNPAID' },
                { label: t('common.leaveTypes.MATERNITY'), value: 'MATERNITY' },
              ],
            },
            {
              type: 'select',
              name: 'leaveKind',
              label: t('staff.leave.filterKind'),
              options: [
                { label: t('staff.leave.allKinds'), value: '' },
                { label: t('common.leaveKinds.DAILY'), value: 'DAILY' },
                { label: t('common.leaveKinds.SHIFT'), value: 'SHIFT' },
              ],
            },
            {
              type: 'date',
              name: 'leaveStart',
              label: t('staff.leave.from'),
            },
            {
              type: 'date',
              name: 'leaveEnd',
              label: t('staff.leave.to'),
            },
          ]}
          initialValues={{
            leaveType: '',
            leaveKind: '',
            leaveStart: '',
            leaveEnd: '',
          }}
          onSearch={handleSearch}
          showReset
          onReset={() =>
            handleSearch({ leaveType: '', leaveKind: '', leaveStart: '', leaveEnd: '' })
          }
        />
      }
    >
      {/* List content */}
      <DataGrid
        rows={leaveRequests}
        loading={isLoading}
        loadingText={t('staff.leave.loading')}
        emptyDataText={t('staff.leave.empty')}
        showActionColumn
        multiSort
        sorts={sorts}
        onSort={setSorts}
        columns={[
          {
            id: 'leaveKind',
            header: t('staff.leave.table.kind'),
            sortable: true,
            render: (req) => (
              <span className="badge bg-secondary">{translateLeaveKind(req.leaveKind)}</span>
            ),
          },
          {
            id: 'leaveType',
            header: t('staff.leave.table.type'),
            sortable: true,
            render: (req) => (
              <strong className="text-nowrap">{translateLeaveType(req.leaveType)}</strong>
            ),
          },
          {
            id: 'startDate',
            header: t('staff.leave.table.start'),
            sortable: true,
            render: (req) => <span className="text-nowrap">{req.startDate || '-'}</span>,
          },
          {
            id: 'endDate',
            header: t('staff.leave.table.start'),
            sortable: true,
            render: (req) => <span className="text-nowrap">{req.endDate || '-'}</span>,
          },
          {
            id: 'shiftDate',
            header: t('staff.leave.table.shiftDate'),
            sortable: true,
            render: (req) => <span className="text-nowrap">{req.shiftDate || '-'}</span>,
          },
          {
            id: 'shiftName',
            header: t('staff.leave.table.shiftInfo'),
            sortable: true,
            render: (req) => (
              <span className="text-nowrap">
                {req.shiftId ? shiftByIdMap.get(req.shiftId)?.name : '-'}
              </span>
            ),
          },
          {
            id: 'reason',
            header: t('staff.leave.table.reason'),
            render: (req) => (
              <p
                style={{
                  maxWidth: '150px',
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
            id: 'status',
            header: t('staff.leave.table.status'),
            sortable: true,
            render: (req) => {
              const { text, badgeClass } = getApproveStatusLabelAndClass(req.status);
              return <span className={`badge ${badgeClass}`}>{text}</span>;
            },
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (req) => (
              <span className="badge badge-outline">{formatDateTimeVi(req.createdAt || '')}</span>
            ),
          },
          {
            id: 'approvedAt',
            header: t('common.table.approvedAt'),
            sortable: true,
            render: (req) =>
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
            render: (req) => (req.approvedBy ? <span>{req.approvedBy}</span> : '-'),
          },
        ]}
        actionColumnRender={(req) => (
          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => setSelectedRequest(req)}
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
export default LeaveRequestPage;
