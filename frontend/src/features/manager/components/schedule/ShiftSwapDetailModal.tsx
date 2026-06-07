import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import apis from '@/apis';
import type { ShiftSwapResponse } from '@/types/schedule.types';
import { formatDateTimeVi } from '@/utils/dateHelper';
import { useQuery } from '@tanstack/react-query';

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
  const { data: requesterDetailsRes, isLoading: isLoadingRequester } = useQuery({
    queryKey: ['staffDetails'],
    queryFn: () => apis.common.getStaffById(request?.requesterId || ''),
    enabled: !!request,
  });

  const { data: targetDetailsRes, isLoading: isLoadingTargetStaff } = useQuery({
    queryKey: ['staffDetails'],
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

  const requesterShift = requesterShiftDetails?.data.data;
  const targetShift = targetShiftDetails?.data.data;

  const isLoading =
    isLoadingRequester || isLoadingTargetStaff || isLoadingRequesterShift || isLoadingTargetShift;

  const statusBadgeClass =
    request?.managerApprovedStatus === 'A'
      ? 'badge badge-success'
      : request?.managerApprovedStatus === 'R'
        ? 'badge badge-danger'
        : 'badge badge-primary';

  const requestTypeName = useMemo(() => {
    if (!request?.swapType) return '';

    switch (request.swapType) {
      case 'SWAP':
        return 'Đổi ca (SWAP)';
      case 'GIVE':
        return 'Nhường ca (GIVE)';
    }
  }, [request?.swapType]);

  const statusName = useMemo(() => {
    if (!request?.status) return '';

    switch (request.status) {
      case 'OPEN':
        return 'Đã mở';
      case 'ACCEPTED':
        return 'Đã nhận';
      case 'APPROVED':
        return 'Đã duyệt';
      case 'REJECTED':
        return 'Đã từ chối';
      default:
        return 'Trạng thái không hợp lệ';
    }
  }, [request]);

  const isPendingApprove = useMemo(() => {
    if (!request || request.status !== 'ACCEPTED') return false;
    return request.targetApprovedStatus === 'A' && request.managerApprovedStatus === 'N';
  }, [request]);

  return createPortal(
    <div id="shiftSwapRequestDetailModal" className={`modal-overlay ${request ? 'show' : ''}`}>
      <div className="modal-container" style={{ maxWidth: 600, width: '90%' }}>
        {/* Header */}
        <div className="modal-header">
          <h2>Chi tiết Đổi ca &amp; Nhường ca</h2>
          <button className="close-modal" onClick={onClose}>
            &times;
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          <div
            className="leave-detail-card glass-panel p-3 mb-4"
            style={{
              background: 'rgba(255, 255, 255, 0.4)',
              borderRadius: 12,
              border: '1px solid rgba(226, 232, 240, 0.8)',
            }}
          >
            {isLoading ? (
              <>Đang tải thông tin chi tiết...</>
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
                    <h3 className="mb-0 fw-bold" style={{ color: '#1e1b4b', fontSize: '1.15rem' }}>
                      {requester?.fullName}
                    </h3>
                    <div
                      className="text-muted small"
                      style={{ fontSize: '0.85rem', color: '#64748b' }}
                    >
                      Mã nhân viên: {requester?.code}
                    </div>
                    <div
                      className="staff-position"
                      style={{ fontSize: 11, color: '#9ca3af', fontStyle: 'italic' }}
                    >
                      {requester?.position?.name}
                    </div>
                  </div>
                </div>

                <hr style={{ borderColor: 'rgba(226, 232, 240, 0.8)', margin: '12px 0' }} />

                {/* Request Meta */}
                <div
                  className="row g-3"
                  style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}
                >
                  <div>
                    <span
                      className="text-muted d-block small"
                      style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase' }}
                    >
                      Loại yêu cầu
                    </span>
                    <strong style={{ color: '#4f46e5', fontSize: '0.95rem' }}>
                      {requestTypeName}
                    </strong>
                  </div>
                  <div>
                    <span
                      className="text-muted d-block small"
                      style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase' }}
                    >
                      Hạn xử lý
                    </span>
                    <strong style={{ fontSize: '0.95rem' }}>
                      {formatDateTimeVi(request?.expiresAt || '')}
                    </strong>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <span
                      className="text-muted d-block small"
                      style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase' }}
                    >
                      Ca gốc (Người gửi)
                    </span>
                    <strong style={{ fontSize: '0.95rem' }}>
                      {request?.desiredWorkDate || 'Unknown ID'}:{' '}
                      {requesterShift?.name || 'Unknown Name'}
                    </strong>
                  </div>
                  {request?.targetAssignmentId && (
                    <div style={{ gridColumn: 'span 2' }}>
                      <span
                        className="text-muted d-block small"
                        style={{
                          fontSize: '0.75rem',
                          color: '#64748b',
                          textTransform: 'uppercase',
                        }}
                      >
                        Ca muốn đổi (Nhận về)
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
                    style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase' }}
                  >
                    Lý do
                  </span>
                  <div
                    className="p-2 bg-light rounded mt-1"
                    style={{
                      minHeight: 50,
                      fontStyle: 'italic',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: 8,
                      padding: 8,
                      fontSize: '0.9rem',
                      color: '#334155',
                      marginTop: 4,
                    }}
                  >
                    {(request?.reason || request?.reason?.trim()) ?? 'Không có lý do.'}
                  </div>
                </div>

                {/* Target Staff Section */}
                {targetStaff && (
                  <div
                    className="d-flex flex-column gap-3 p-3 mt-3"
                    style={{ border: '1px solid #e2e8f0', borderRadius: 8 }}
                  >
                    {/* <hr style={{ margin: '12px 0' }} /> */}
                    <span
                      className="text-muted d-block small"
                      style={{
                        fontSize: '0.75rem',
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      Nhân viên nhận ca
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
                          style={{ color: '#1e1b4b', fontSize: '1.15rem' }}
                        >
                          {targetStaff.fullName}
                        </h3>
                        <div
                          className="text-muted small"
                          style={{ fontSize: '0.85rem', color: '#64748b' }}
                        >
                          Mã nhân viên: {targetStaff.code}
                        </div>
                        <div
                          className="staff-position"
                          style={{ fontSize: 11, color: '#9ca3af', fontStyle: 'italic' }}
                        >
                          {targetStaff.position?.name}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <hr style={{ borderColor: 'rgba(226, 232, 240, 0.8)', margin: '12px 0' }} />

                {/* Status */}
                <div
                  style={{
                    marginTop: 16,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Trạng thái:</span>
                  <span className={statusBadgeClass}>{statusName}</span>
                </div>
              </>
            )}
          </div>

          {/* Footer Actions */}
          {isPendingApprove && (
            <div
              className="modal-footer"
              style={{
                display: 'flex',
                gap: 12,
                marginTop: 24,
                borderTop: '1px solid #e2e8f0',
                paddingTop: 16,
                justifyContent: 'flex-end',
              }}
            >
              <button
                type="button"
                className="btn btn-success"
                style={{ padding: '10px 16px', borderRadius: 8, flex: 1 }}
                onClick={() => request && onApprove(request)}
              >
                Phê duyệt
              </button>
              <button
                type="button"
                className="btn btn-danger"
                style={{ padding: '10px 16px', borderRadius: 8, flex: 1 }}
                onClick={() => request && onReject(request)}
              >
                Từ chối
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ShiftSwapDetailModal;
