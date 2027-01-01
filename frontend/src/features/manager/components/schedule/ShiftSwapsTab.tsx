import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import type {
  WeekNavigation,
  ScheduleDataState,
  ShiftSwapResponse,
} from '../../types/schedule.types';
import { useShiftSwaps } from '../../hooks/schedule/useShiftSwaps';
import { SHIFT_SWAP_STATUS_OPTIONS } from '../../constants/schedule.constants';
import { formatDate, formatDateTime } from '@/utils/dateHelper';
import type { ShiftSwapStatus } from '@/types/enumerate.types';
import ShiftSwapDetailModal from './ShiftSwapDetailModal';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import apis from '@/apis';
import { translateSwapStatus } from '@/utils/schedule';
import CommonSelect from '@/components/common/CommonSelect';
import DataGrid from '@/components/common/DataGrid';
import ActionButton from '@/components/common/ActionButton';

interface ShiftSwapsTabProps {
  schedule: ScheduleDataState;
  week: WeekNavigation;
}

export const ShiftSwapsTab: React.FC<ShiftSwapsTabProps> = ({ schedule, week }) => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const swapRequestId = searchParams.get('id');

  const [statusFilter, setStatusFilter] = useState<string | null>('');
  const [selectedRequest, setSelectedRequest] = useState<ShiftSwapResponse | null>(null);

  const { shiftSwaps, isSwapsLoading, approveSwap, rejectSwap } = useShiftSwaps(
    week.startStr,
    week.endStr,
    statusFilter || '',
    true
  );

  const allowedStatuses: ShiftSwapStatus[] = ['ACCEPTED', 'APPROVED', 'REJECTED', 'COMPLETED'];
  const filteredShiftSwaps = shiftSwaps.filter(
    (req) => req.status != null && allowedStatuses.includes(req.status)
  );

  const handleApprove = async (req: ShiftSwapResponse) => {
    const typeLabel =
      req.swapType === 'SWAP'
        ? t('manager.schedule.swapTab.swapBadge')
        : t('manager.schedule.swapTab.giveBadge');
    const conf = await showConfirm(
      t('manager.schedule.swapTab.approveConfirm', {
        type: typeLabel.toLowerCase(),
        name: req.requesterName,
      }),
      {
        title: t('manager.schedule.swapTab.approveTitle'),
        confirmText: t('manager.schedule.swapTab.approve'),
        type: 'info',
      }
    );
    if (conf)
      approveSwap(
        { requestId: req.id, version: req.version ?? 0 },
        {
          onSuccess: () => {
            setSelectedRequest(null);
          },
        }
      );
  };

  const handleReject = async (req: ShiftSwapResponse) => {
    const typeLabel =
      req.swapType === 'SWAP'
        ? t('manager.schedule.swapTab.swapBadge')
        : t('manager.schedule.swapTab.giveBadge');
    const conf = await showConfirm(
      t('manager.schedule.swapTab.rejectConfirm', {
        type: typeLabel.toLowerCase(),
        name: req.requesterName,
      }),
      {
        title: t('manager.schedule.swapTab.rejectTitle'),
        confirmText: t('manager.schedule.swapTab.reject'),
        type: 'danger',
      }
    );
    if (conf)
      rejectSwap(
        { requestId: req.id, version: req.version ?? 0 },
        {
          onSuccess: () => {
            setSelectedRequest(null);
          },
        }
      );
  };

  useEffect(() => {
    if (swapRequestId) {
      apis.schedule
        .getShiftSwapRequestById(swapRequestId)
        .then((res) => {
          const shiftSwap = res.data?.data;
          if (shiftSwap) {
            setSelectedRequest(shiftSwap);
            if (shiftSwap.requesterWorkDate) {
              week.navigateToWeekOf(new Date(shiftSwap.requesterWorkDate));
            }
          }
        })
        .catch((err) => {
          console.error('Lỗi khi tải thông tin yêu cầu:', err);
        });
    }
  }, [swapRequestId, week]);

  return (
    <>
      <div id="gridByShiftSwap" className="sub-tab-pane active">
        {/* Status filter dropdown */}
        <div
          className="swap-filter-bar mb-3 d-flex align-items-center gap-2"
          style={{
            padding: '10px 16px',
            borderRadius: '12px',
          }}
        >
          <span className="fw-bold text-sm text-nowrap text-primary">
            {t('manager.schedule.swapTab.filterStatus')}
          </span>
          <CommonSelect
            id="shiftSwapStatusFilter"
            clearable
            value={statusFilter || ''}
            onChange={(value) => setStatusFilter(value as string | null)}
            options={[
              { value: '', label: t('manager.schedule.swapTab.allStatuses') },
              ...SHIFT_SWAP_STATUS_OPTIONS.map((opt) => ({
                value: opt.value,
                label: translateSwapStatus(opt.value).text,
              })),
            ]}
          />
        </div>
        <DataGrid
          rows={filteredShiftSwaps}
          emptyDataText={t('manager.schedule.swapTab.empty')}
          loading={isSwapsLoading}
          loadingText={t('manager.schedule.swapTab.loading')}
          showActionColumn={true}
          columns={[
            {
              id: 'requester',
              header: t('manager.schedule.swapTab.requester'),
              render: (item) => (
                <>
                  <strong>{item.requesterName}</strong>
                  <div className="text-muted text-xs">{item.requesterCode || ''}</div>
                </>
              ),
            },
            {
              id: 'type',
              header: t('manager.schedule.swapTab.type'),
              render: (item) => (
                <span
                  className={`badge ${
                    item.swapType === 'SWAP' ? 'badge-warning' : 'badge-outline'
                  }`}
                >
                  {item.swapType === 'SWAP'
                    ? t('manager.schedule.swapTab.swapBadge')
                    : t('manager.schedule.swapTab.giveBadge')}
                </span>
              ),
            },
            {
              id: 'myShift',
              header: t('manager.schedule.swapTab.myShift'),
              render: (item) => {
                const reqShift = schedule.getShiftDetails(item.requesterShiftId);
                const reqZone = schedule.getZoneDetails(item.requesterZoneId);
                const reqDateStr = item.requesterWorkDate ? formatDate(item.requesterWorkDate) : '';
                return (
                  <>
                    <div>
                      <strong>
                        {reqShift ? reqShift.name : `Ca ID: ${item.requesterShiftId}`}
                      </strong>
                    </div>
                    <div className="text-muted text-xs">{reqDateStr}</div>
                    <div className="text-muted text-xs d-inline-flex align-items-center gap-1">
                      <MapPin size={12} aria-hidden="true" style={{ flexShrink: 0 }} />
                      <span>
                        {reqZone ? reqZone.name : t('manager.schedule.staffGrid.general')}
                      </span>
                    </div>
                  </>
                );
              },
            },
            {
              id: 'desiredShift',
              header: t('manager.schedule.swapTab.desiredShift'),
              render: (item) => {
                const tarShift = schedule.getShiftDetails(
                  item.targetShiftId || item.desiredShiftId
                );
                const tarZone = schedule.getZoneDetails(item.targetZoneId || item.requesterZoneId);
                const tarDateStr = item.targetWorkDate
                  ? formatDate(String(item.targetWorkDate))
                  : '';
                return (
                  <div>
                    <div>
                      <strong>{tarShift ? tarShift.name : `Ca ID: ${item.targetShiftId}`}</strong>
                    </div>
                    <div className="text-muted text-xs">{tarDateStr}</div>
                    <div className="text-muted text-xs d-inline-flex align-items-center gap-1">
                      <MapPin size={12} aria-hidden="true" style={{ flexShrink: 0 }} />
                      <span>
                        {tarZone ? tarZone.name : t('manager.schedule.staffGrid.general')}
                      </span>
                    </div>
                  </div>
                );
              },
            },
            {
              id: 'partner',
              header: t('manager.schedule.swapTab.partner'),
              render: (item) => (
                <>
                  <strong>{item.targetStaffName}</strong>
                  <br />
                  <small className="text-muted text-xs">{item.targetStaffCode}</small>
                </>
              ),
            },
            {
              id: 'acceptedAt',
              header: t('manager.schedule.swapTab.acceptedAt'),
              render: (item) => <span>{formatDateTime(item.acceptedAt || '')}</span>,
            },
            {
              id: 'status',
              header: t('manager.schedule.swapTab.status'),
              render: (item) => {
                const status = translateSwapStatus(item.status || '');
                return <span className={`badge ${status.badgeClass}`}>{status.text}</span>;
              },
            },
          ]}
          actionColumnRender={(item) => (
            <div className="cell-actions">
              <ActionButton type="view" onClick={() => setSelectedRequest(item)} />
            </div>
          )}
        />
      </div>
      <ShiftSwapDetailModal
        request={selectedRequest}
        onClose={() => {
          const newParams = new URLSearchParams(searchParams);
          newParams.delete('id');
          setSearchParams(newParams);
          setSelectedRequest(null);
        }}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </>
  );
};

export default ShiftSwapsTab;
