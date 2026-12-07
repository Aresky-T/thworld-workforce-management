import React, { useMemo } from 'react';
import Modal from '@/components/common/Modal';
import type { LeaveRequestResponse, ScheduleDataState } from '../../types/schedule.types';
import showConfirm from '@/components/common/ConfirmModal';
import { formatDate, getApproveStatusLabelAndClass } from '@/utils/dateHelper';
import { useTranslation } from 'react-i18next';

type LeaveRequestDetailModalProps = {
  leaveRequest: LeaveRequestResponse;
  schedule: ScheduleDataState;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onClose: () => void;
};

const LeaveRequestDetailModal: React.FC<LeaveRequestDetailModalProps> = ({
  leaveRequest,
  schedule,
  onApprove,
  onReject,
  onClose,
}) => {
  const { t } = useTranslation();

  const leaveTypeNameRendered = useMemo(() => {
    switch (leaveRequest.leaveType) {
      case 'PERSONAL':
        return t('manager.schedule.leaveDetailModal.types.PERSONAL');
      case 'SICK_LEAVE':
        return t('manager.schedule.leaveDetailModal.types.SICK_LEAVE');
      case 'ANNUAL_LEAVE':
        return t('manager.schedule.leaveDetailModal.types.ANNUAL_LEAVE');
      case 'UNPAID':
        return t('manager.schedule.leaveDetailModal.types.UNPAID');
      case 'MATERNITY':
        return t('manager.schedule.leaveDetailModal.types.MATERNITY');
      default:
        return leaveRequest.leaveType;
    }
  }, [leaveRequest.leaveType, t]);

  const statusInfo = getApproveStatusLabelAndClass(leaveRequest.status || '');

  const staffObj = schedule.staffsCache.find(
    (s) => String(s.id) === String(leaveRequest.staffId)
  );
  const shiftDetail = leaveRequest.shiftId
    ? schedule.getShiftDetails(leaveRequest.shiftId)
    : null;
  const isPending = leaveRequest.status === 'N' || leaveRequest.status === 'PENDING';

  return (
    <Modal
      isOpen={!!leaveRequest}
      onClose={onClose}
      title={t('manager.schedule.leaveDetailModal.title')}
      size="md"
      readOnly={true}
      closeOnOverlayClick={true}
      customFooter={
        isPending ? (
          <div className="d-flex gap-2 w-100 justify-content-end">
            <button
              type="button"
              className="btn btn-secondary flex-1"
              onClick={onClose}
            >
              {t('common.action.close')}
            </button>
            <button
              type="button"
              className="btn btn-success flex-1"
              onClick={async () => {
                const conf = await showConfirm(
                  t('manager.schedule.leaveDetailModal.approveConfirm', {
                    name: staffObj?.fullName || t('manager.schedule.leaveTab.staff'),
                  })
                );
                if (conf && leaveRequest.id) {
                  onApprove(leaveRequest.id);
                  onClose();
                }
              }}
            >
              {t('manager.schedule.leaveDetailModal.approveBtn')}
            </button>
            <button
              type="button"
              className="btn btn-danger flex-1"
              onClick={async () => {
                const conf = await showConfirm(
                  t('manager.schedule.leaveDetailModal.rejectConfirm', {
                    name: staffObj?.fullName || t('manager.schedule.leaveTab.staff'),
                  })
                );
                if (conf && leaveRequest.id) {
                  onReject(leaveRequest.id);
                  onClose();
                }
              }}
            >
              {t('manager.schedule.leaveDetailModal.rejectBtn')}
            </button>
          </div>
        ) : undefined
      }
    >
      <div
        className="leave-detail-card glass-panel p-3 mb-0"
        style={{
          borderRadius: '12px',
        }}
      >
        <div className="d-flex align-items-center gap-3 mb-3">
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: '#4f46e5',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
            }}
          >
            {staffObj?.fullName?.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h3 className="mb-0 fw-bold" style={{ fontSize: '1rem', color: 'var(--text-main)' }}>
              {staffObj?.fullName || t('manager.schedule.leaveTab.staff')}
            </h3>
            <small className="text-muted">
              {t('manager.schedule.leaveDetailModal.staffCode', {
                code: staffObj?.code || 'N/A',
              })}
            </small>
          </div>
        </div>
        <hr style={{ borderColor: 'var(--surface-border)', margin: '10px 0' }} />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
            fontSize: '0.85rem',
          }}
        >
          <div>
            <span className="text-muted d-block text-xs uppercase">
              {t('manager.schedule.leaveDetailModal.leaveKind')}
            </span>
            <strong>
              {leaveRequest.leaveKind === 'DAILY'
                ? t('manager.schedule.leaveDetailModal.daily')
                : t('manager.schedule.leaveDetailModal.shiftKind')}
            </strong>
          </div>
          <div>
            <span className="text-muted d-block text-xs uppercase">
              {t('manager.schedule.leaveDetailModal.leaveType')}
            </span>
            <strong>{leaveTypeNameRendered}</strong>
          </div>
          {leaveRequest.leaveKind === 'DAILY' ? (
            <>
              <div>
                <span className="text-muted d-block text-xs uppercase">
                  {t('manager.schedule.leaveDetailModal.startDate')}
                </span>
                <strong>
                  {leaveRequest.startDate ? formatDate(leaveRequest.startDate) : ''}
                </strong>
              </div>
              <div>
                <span className="text-muted d-block text-xs uppercase">
                  {t('manager.schedule.leaveDetailModal.endDate')}
                </span>
                <strong>
                  {leaveRequest.endDate ? formatDate(leaveRequest.endDate) : ''}
                </strong>
              </div>
            </>
          ) : (
            <>
              <div>
                <span className="text-muted d-block text-xs uppercase">
                  {t('manager.schedule.leaveDetailModal.shiftDate')}
                </span>
                <strong>
                  {leaveRequest.shiftDate ? formatDate(leaveRequest.shiftDate) : ''}
                </strong>
              </div>
              <div>
                <span className="text-muted d-block text-xs uppercase">
                  {t('manager.schedule.leaveDetailModal.shift')}
                </span>
                <strong>
                  {shiftDetail
                    ? `${shiftDetail.name} (${shiftDetail.startTime?.slice(0, 5)}-${shiftDetail.endTime?.slice(0, 5)})`
                    : `Ca ID: ${leaveRequest.shiftId}`}
                </strong>
              </div>
            </>
          )}
        </div>
        <div className="mt-3">
          <span className="text-muted text-xs uppercase">
            {t('manager.schedule.leaveDetailModal.reasonLabel')}
          </span>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.3)',
              padding: '6px 10px',
              borderRadius: '6px',
              fontSize: '0.85rem',
              fontStyle: 'italic',
              color: 'var(--text-main)',
              border: '1px solid var(--surface-border)',
              marginTop: '4px',
            }}
          >
            {leaveRequest.reason || t('manager.schedule.leaveDetailModal.noReason')}
          </div>
        </div>
        <div className="mt-3">
          <span className="text-muted text-xs mr-2">
            {t('manager.schedule.leaveDetailModal.statusLabel')}
          </span>
          <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.text}</span>
        </div>
      </div>
    </Modal>
  );
};

export default LeaveRequestDetailModal;
