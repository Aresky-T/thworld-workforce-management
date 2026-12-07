import apis from '@/apis';
import { useStaffStore } from '@/store/useStaffStore';
import type { ShiftSwapResponse } from '@/types/schedule.types';
import { formatDate, formatDateTime } from '@/utils/dateHelper';
import { translateSwapStatus } from '@/utils/schedule';
import { useQuery } from '@tanstack/react-query';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/common/Modal';

const RequestDetailsModal: React.FC<{
  request: ShiftSwapResponse | null;
  onClose: () => void;
}> = ({ request, onClose }) => {
  const { t } = useTranslation();
  const branchId = useStaffStore().branchId; // Get branchId from staff store

  // Fetch Master shifts for dropdown/rendering mapping
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', branchId],
    queryFn: () =>
      apis.common.getAllShiftsWithFilter(
        { branchId: branchId, status: 'A' },
        { page: 0, size: 100 }
      ),
    enabled: !!branchId,
  });
  const shiftsCache = shiftsRes?.data?.data?.content || [];

  // Helper mapping: shiftId/code -> shift details
  const getShiftDetails = (shiftId: any) => {
    return shiftsCache.find((s: any) => s.id === shiftId || s.code === shiftId);
  };

  const renderShiftSwapType = (type?: string) => {
    return t(`staff.swap.types.${type}`);
  };

  // Swap status
  const requestStatus = useMemo(() => translateSwapStatus(request?.status || ''), [request]);

  return (
    <Modal
      isOpen={!!request}
      onClose={onClose}
      title={t('staff.swap.modalDetailTitle')}
      size="md"
      readOnly={true}
      closeOnOverlayClick={true}
    >
      <div className="mt-3">
        <div className="d-flex justify-content-between py-2 border-bottom">
          <span className="text-muted">{t('staff.swap.requesterName')}</span>
          <span className="fw-bold">
            {request?.requesterName} ({request?.requesterCode})
          </span>
        </div>
        <div className="d-flex justify-content-between py-2 border-bottom">
          <span className="text-muted">{t('staff.swap.detailType')}</span>
          <span className="fw-bold">{renderShiftSwapType(request?.swapType)}</span>
        </div>
        <div className="py-2 border-bottom">
          <span className="text-muted d-block mb-1">{t('staff.swap.detailMyShift')}</span>
          <p
            className="mb-0 fw-semibold"
            style={{
              background: 'rgba(255,255,255,0.02)',
              padding: '8px',
              borderRadius: '6px',
            }}
          >
            {formatDate(request?.requesterWorkDate || '')} {' - '}
            {getShiftDetails(request?.requesterShiftId)?.name || request?.requesterShiftId}
          </p>
        </div>
        {request?.swapType === 'SWAP' && (
          <div className="py-2 border-bottom">
            <span className="text-muted d-block mb-1">{t('staff.swap.detailDesShift')}</span>
            <p
              className="mb-0 fw-semibold"
              style={{
                background: 'rgba(255,255,255,0.02)',
                padding: '8px',
                borderRadius: '6px',
              }}
            >
              {t('staff.swap.detailDate')} {formatDate(request?.desiredWorkDate || '')}
              <br />
              {t('staff.swap.detailShift')}{' '}
              {getShiftDetails(request?.desiredShiftId)?.name || request?.desiredShiftId}
            </p>
          </div>
        )}
        <div className="py-2 border-bottom">
          <span className="text-muted d-block mb-1">{t('staff.swap.detailReason')}</span>
          <p
            className="mb-0 fw-semibold"
            style={{
              background: 'rgba(255,255,255,0.02)',
              padding: '8px',
              borderRadius: '6px',
            }}
          >
            {request?.reason || t('staff.desired.reasonEmpty') || 'Không có lý do ghi nhận.'}
          </p>
        </div>
        <div className="d-flex justify-content-between py-2 border-bottom">
          <span className="text-muted">{t('staff.swap.detailExpired')}</span>
          <span className="fw-semibold">{formatDateTime(request?.expiresAt || '')}</span>
        </div>
        <div className="d-flex justify-content-between py-2 border-bottom">
          <span className="text-muted">{t('staff.swap.detailStatus')}</span>
          <span className={`badge ${requestStatus.badgeClass}`}>{requestStatus.text}</span>
        </div>
      </div>
    </Modal>
  );
};

export default RequestDetailsModal;
