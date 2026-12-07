import React, { useEffect, useState } from 'react';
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
          <span className="fw-bold text-sm text-primary">
            {t('manager.schedule.swapTab.filterStatus')}
          </span>
          <select
            id="shiftSwapStatusFilter"
            value={statusFilter || ''}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: '220px', borderRadius: '8px', background: 'none' }}
          >
            <option value="">{t('manager.schedule.swapTab.allStatuses')}</option>
            {SHIFT_SWAP_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {translateSwapStatus(opt.value).text}
              </option>
            ))}
          </select>
        </div>

        {isSwapsLoading ? (
          <div className="text-center py-5 text-muted">{t('manager.schedule.swapTab.loading')}</div>
        ) : (
          <div className="table-container" style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('manager.schedule.swapTab.requester')}</th>
                  <th>{t('manager.schedule.swapTab.type')}</th>
                  <th>{t('manager.schedule.swapTab.myShift')}</th>
                  <th>{t('manager.schedule.swapTab.desiredShift')}</th>
                  <th>{t('manager.schedule.swapTab.partner')}</th>
                  <th>{t('manager.schedule.swapTab.acceptedAt')}</th>
                  <th>{t('manager.schedule.swapTab.status')}</th>
                  <th>{t('manager.schedule.swapTab.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredShiftSwaps.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty-state text-center py-4">
                      {t('manager.schedule.swapTab.empty')}
                    </td>
                  </tr>
                ) : (
                  filteredShiftSwaps.map((item) => {
                    const status = translateSwapStatus(item.status || '');
                    const reqShift = schedule.getShiftDetails(item.requesterShiftId);
                    const reqZone = schedule.getZoneDetails(item.requesterZoneId);
                    const reqDateStr = item.requesterWorkDate
                      ? formatDate(item.requesterWorkDate)
                      : '';

                    const tarShift = schedule.getShiftDetails(
                      item.targetShiftId || item.desiredShiftId
                    );
                    const tarZone = schedule.getZoneDetails(
                      item.targetZoneId || item.requesterZoneId
                    );
                    const tarDateStr = item.targetWorkDate
                      ? formatDate(String(item.targetWorkDate))
                      : '';

                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.requesterName}</strong>
                          <div className="text-muted text-xs">{item.requesterCode || ''}</div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              item.swapType === 'SWAP' ? 'badge-warning' : 'badge-outline'
                            }`}
                          >
                            {item.swapType === 'SWAP'
                              ? t('manager.schedule.swapTab.swapBadge')
                              : t('manager.schedule.swapTab.giveBadge')}
                          </span>
                        </td>
                        <td>
                          <div>
                            <strong>
                              {reqShift ? reqShift.name : `Ca ID: ${item.requesterShiftId}`}
                            </strong>
                          </div>
                          <div className="text-muted text-xs">{reqDateStr}</div>
                          <div className="text-muted text-xs">
                            📍 {reqZone ? reqZone.name : t('manager.schedule.staffGrid.general')}
                          </div>
                        </td>
                        <td>
                          {item.swapType === 'SWAP' ? (
                            <div>
                              <div>
                                <strong>
                                  {tarShift ? tarShift.name : `Ca ID: ${item.targetShiftId}`}
                                </strong>
                              </div>
                              <div className="text-muted text-xs">{tarDateStr}</div>
                              <div className="text-muted text-xs">
                                📍{' '}
                                {tarZone ? tarZone.name : t('manager.schedule.staffGrid.general')}
                              </div>
                            </div>
                          ) : (
                            <span>-</span>
                          )}
                        </td>
                        <td>
                          <strong>{item.targetStaffName}</strong>
                          <br />
                          <small className="text-muted text-xs">{item.targetStaffCode}</small>
                        </td>
                        <td>
                          <span>{formatDateTime(item.acceptedAt || '')}</span>
                        </td>
                        <td>
                          <span className={`badge ${status.badgeClass}`}>{status.text}</span>
                        </td>
                        <td>
                          <div className="cell-actions">
                            <button
                              className="btn btn-outline btn-sm text-nowrap"
                              onClick={() => setSelectedRequest(item)}
                            >
                              {t('manager.schedule.swapTab.detailBtn')}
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
        )}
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
