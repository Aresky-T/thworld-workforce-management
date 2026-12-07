import React, { useMemo } from 'react';
import Modal from '@/components/common/Modal';
import apis from '@/apis';
import type { ShiftSwapResponse } from '@/types/schedule.types';
import { formatDateTime } from '@/utils/dateHelper';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { translateSwapStatus } from '@/utils/schedule';

interface ShiftSwapDetailModalProps {
  request: ShiftSwapResponse | null;
  onClose: () => void;
  onApprove: (request: ShiftSwapResponse) => void;
  onReject: (request: ShiftSwapResponse) => void;
}

const ShiftSwapDetailModal: React.FC<ShiftSwapDetailModalProps> = ({
  request,
  onClose,
  onApprove,
  onReject,
}) => {
  const { t } = useTranslation();

  const { data: requesterDetailsRes, isLoading: isLoadingRequester } = useQuery({
    queryKey: ['requesterStaffDetails'],
    queryFn: () => apis.common.getStaffById(request?.requesterId || ''),
    enabled: !!request,
  });

  const { data: targetDetailsRes, isLoading: isLoadingTargetStaff } = useQuery({
    queryKey: ['targetStaffDetails'],
    queryFn: () => apis.common.getStaffById(request?.targetId || ''),
    enabled: !!request && request.targetId != null,
  });

  const { data: requesterShiftDetails, isLoading: isLoadingRequesterShift } = useQuery({
    queryKey: ['requesterShiftDetails'],
    queryFn: () => apis.common.getShiftById(request?.requesterShiftId || ''),
    enabled: !!request && request.requesterShiftId != null,
  });

  const { data: targetShiftDetails, isLoading: isLoadingTargetShift } = useQuery({
    queryKey: ['targetShiftDetails'],
    queryFn: () => apis.common.getShiftById(request?.targetShiftId || ''),
    enabled: !!request && request.targetShiftId != null,
  });

  const requester = requesterDetailsRes?.data.data;
  const targetStaff = targetDetailsRes?.data.data;
  console.log(targetStaff);

  const requesterShift = requesterShiftDetails?.data.data;
  const targetShift = targetShiftDetails?.data.data;

  const isLoading =
    isLoadingRequester || isLoadingTargetStaff || isLoadingRequesterShift || isLoadingTargetShift;

  const requestTypeName = useMemo(() => {
    if (!request?.swapType) return '';

    switch (request.swapType) {
      case 'SWAP':
        return t('manager.schedule.swapDetailModal.swapTypeLabel.SWAP');
      case 'GIVE':
        return t('manager.schedule.swapDetailModal.swapTypeLabel.GIVE');
      default:
        return request.swapType;
    }
  }, [request?.swapType, t]);

  const swapStatus = useMemo(() => translateSwapStatus(request?.status || ''), [request]);

  const isPendingApprove = useMemo(() => !!request && request.status === 'ACCEPTED', [request]);

  return (
    <Modal
      isOpen={!!request}
      onClose={onClose}
      title={t('manager.schedule.swapDetailModal.title')}
      size="md"
      readOnly={true}
      closeOnOverlayClick={true}
      customFooter={
        isPendingApprove ? (
          <div className="d-flex gap-2 w-100 justify-content-end">
            <button type="button" className="btn btn-secondary flex-1" onClick={onClose}>
              {t('common.action.close')}
            </button>
            <button
              type="button"
              className="btn btn-success flex-1"
              onClick={() => request && onApprove(request)}
            >
              {t('manager.schedule.swapDetailModal.approveBtn')}
            </button>
            <button
              type="button"
              className="btn btn-danger flex-1"
              onClick={() => request && onReject(request)}
            >
              {t('manager.schedule.swapDetailModal.rejectBtn')}
            </button>
          </div>
        ) : undefined
      }
    >
      {isLoading ? (
          <>{t('manager.schedule.swapDetailModal.loading')}</>
        ) : (
          <>
            {/* Requester Info */}
            <div className="d-flex align-items-center gap-3 mb-3">
              <div
                className="staff-avatar"
                style={{
                  width: 48,
                  height: 48,
                  fontSize: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  background: '#4f46e5',
                  color: '#fff',
                  fontWeight: 'bold',
                }}
              >
                {requester?.avatarUrl ? '' : requester?.fullName.split(' ')[0].charAt(0)}
              </div>
              <div>
                <h3
                  className="mb-0 fw-bold"
                  style={{ color: 'var(--text-main)', fontSize: '1.15rem' }}
                >
                  {requester?.fullName}
                </h3>
                <div className="text-muted small" style={{ fontSize: '0.85rem' }}>
                  {t('manager.schedule.swapDetailModal.staffCode', { code: requester?.code })}
                </div>
                <div
                  className="staff-position"
                  style={{
                    fontSize: 11,
                    color: 'var(--text-muted)',
                    fontStyle: 'italic',
                    opacity: 0.8,
                  }}
                >
                  {requester?.position?.name}
                </div>
              </div>
            </div>

            <hr style={{ borderColor: 'var(--surface-border)', margin: '12px 0' }} />

            {/* Request Meta */}
            <div
              className="row g-3"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}
            >
              <div>
                <span
                  className="text-muted d-block small"
                  style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}
                >
                  {t('manager.schedule.swapDetailModal.requestType')}
                </span>
                <strong style={{ color: 'var(--primary)', fontSize: '0.95rem' }}>
                  {requestTypeName}
                </strong>
              </div>
              <div>
                <span
                  className="text-muted d-block small"
                  style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}
                >
                  {t('manager.schedule.swapDetailModal.expiry')}
                </span>
                <strong style={{ fontSize: '0.95rem' }}>
                  {formatDateTime(request?.expiresAt || '')}
                </strong>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <span
                  className="text-muted d-block small"
                  style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}
                >
                  {t('manager.schedule.swapDetailModal.originalShift')}
                </span>
                <strong style={{ fontSize: '0.95rem' }}>
                  {request?.requesterWorkDate || 'Unknown ID'}:{' '}
                  {requesterShift?.name || 'Unknown Name'}
                </strong>
              </div>
              {request?.targetAssignmentId && (
                <div style={{ gridColumn: 'span 2' }}>
                  <span
                    className="text-muted d-block small"
                    style={{
                      fontSize: '0.75rem',
                      textTransform: 'uppercase',
                    }}
                  >
                    {t('manager.schedule.swapDetailModal.swapShift')}
                  </span>
                  <strong style={{ fontSize: '0.95rem' }}>
                    {request?.targetWorkDate}: {targetShift?.name}
                  </strong>
                </div>
              )}
            </div>

            {/* Reason */}
            <div style={{ marginTop: 16 }}>
              <span
                className="text-muted d-block small"
                style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}
              >
                {t('manager.schedule.swapDetailModal.reasonLabel')}
              </span>
              <div
                className="p-2 rounded mt-1"
                style={{
                  minHeight: 50,
                  fontStyle: 'italic',
                  background: 'rgba(15, 23, 42, 0.3)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 8,
                  padding: 8,
                  fontSize: '0.9rem',
                  color: 'var(--text-main)',
                  marginTop: 4,
                }}
              >
                {(request?.reason || request?.reason?.trim()) ??
                  t('manager.schedule.swapDetailModal.noReason')}
              </div>
            </div>

            {/* Target Staff Section */}
            {targetStaff && (
              <div
                className="d-flex flex-column gap-3 p-3 mt-3"
                style={{ border: '1px solid var(--surface-border)', borderRadius: 8 }}
              >
                <span
                  className="text-muted d-block small"
                  style={{
                    fontSize: '0.75rem',
                    textTransform: 'uppercase',
                  }}
                >
                  {t('manager.schedule.swapDetailModal.receiverLabel')}
                </span>
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div
                    className="staff-avatar"
                    style={{
                      width: 48,
                      height: 48,
                      fontSize: '1.25rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '50%',
                      background: '#10b981',
                      color: '#fff',
                      fontWeight: 'bold',
                    }}
                  >
                    {targetStaff?.avatarUrl ? '' : requester?.fullName.split(' ')[0].charAt(0)}
                  </div>
                  <div>
                    <h3
                      className="mb-0 fw-bold"
                      style={{ color: 'var(--text-main)', fontSize: '1.15rem' }}
                    >
                      {targetStaff.fullName}
                    </h3>
                    <div className="text-muted small" style={{ fontSize: '0.85rem' }}>
                      {t('manager.schedule.swapDetailModal.staffCode', {
                        code: targetStaff.code,
                      })}
                    </div>
                    <div
                      className="staff-position"
                      style={{
                        fontSize: 11,
                        color: 'var(--text-muted)',
                        fontStyle: 'italic',
                        opacity: 0.8,
                      }}
                    >
                      {targetStaff.position?.name}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <hr style={{ borderColor: 'var(--surface-border)', margin: '12px 0' }} />

            {/* Status */}
            <div
              style={{
                marginTop: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span className="text-muted" style={{ fontSize: '0.85rem' }}>
                {t('manager.schedule.swapDetailModal.statusLabel')}
              </span>
              <span className={`badge ${swapStatus.badgeClass}`}>{swapStatus.text}</span>
            </div>
          </>
        )}
    </Modal>
  );
};

export default ShiftSwapDetailModal;
