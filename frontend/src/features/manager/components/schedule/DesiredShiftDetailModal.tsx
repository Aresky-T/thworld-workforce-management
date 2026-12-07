import React from 'react';
import Modal from '@/components/common/Modal';
import { showConfirm } from '@/components/common/ConfirmModal';
import { formatDate, getApproveStatusLabelAndClass } from '@/utils/dateHelper';
import { useTranslation } from 'react-i18next';
import type { ScheduleDataState } from '../../types/schedule.types';

interface DesiredShiftDetailModalProps {
  desiredShift: any | null;
  schedule: ScheduleDataState;
  onClose: () => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

const DesiredShiftDetailModal: React.FC<DesiredShiftDetailModalProps> = ({
  desiredShift,
  schedule,
  onClose,
  onApprove,
  onReject,
}) => {
  const { t } = useTranslation();

  if (!desiredShift) return null;
  console.log(desiredShift);

  const staffObj = schedule.staffsCache.find((s) => String(s.id) === String(desiredShift.staffId));
  const shiftDetail = desiredShift.shiftId ? schedule.getShiftDetails(desiredShift.shiftId) : null;
  const isPending = desiredShift.status === 'N' || desiredShift.approveStatus === 'N';
  const statusInfo = getApproveStatusLabelAndClass(
    desiredShift.status || desiredShift.approveStatus
  );

  return (
    <Modal
      isOpen={!!desiredShift}
      onClose={onClose}
      title={t('manager.schedule.desiredDetailModal.title')}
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
                  t('manager.schedule.desiredDetailModal.approveConfirm', {
                    name: staffObj?.fullName || t('manager.schedule.desiredTab.staff'),
                  })
                );
                if (conf) {
                  onApprove(desiredShift.id);
                  onClose();
                }
              }}
            >
              {t('manager.schedule.desiredDetailModal.approveBtn')}
            </button>
            <button
              type="button"
              className="btn btn-danger flex-1"
              onClick={async () => {
                const conf = await showConfirm(
                  t('manager.schedule.desiredDetailModal.rejectConfirm', {
                    name: staffObj?.fullName || t('manager.schedule.desiredTab.staff'),
                  })
                );
                if (conf) {
                  onReject(desiredShift.id);
                  onClose();
                }
              }}
            >
              {t('manager.schedule.desiredDetailModal.rejectBtn')}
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
              background: '#fbbf24',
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
            <h3
              className="mb-0 fw-bold"
              style={{ fontSize: '1rem', color: 'var(--text-main)' }}
            >
              {staffObj?.fullName || t('manager.schedule.desiredTab.staff')}
            </h3>
            <small className="text-muted">
              {t('manager.schedule.desiredDetailModal.staffCode', {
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
              {t('manager.schedule.desiredDetailModal.registeredShift')}
            </span>
            <strong>
              {shiftDetail
                ? `${shiftDetail.name} (${shiftDetail.startTime?.slice(0, 5)}-${shiftDetail.endTime?.slice(0, 5)})`
                : `Ca ID: ${desiredShift.shiftId}`}
            </strong>
          </div>
          <div>
            <span className="text-muted d-block text-xs uppercase">
              {t('manager.schedule.desiredDetailModal.workDate')}
            </span>
            <strong>{desiredShift.workDate ? formatDate(desiredShift.workDate) : ''}</strong>
          </div>
        </div>
        <div className="mt-3">
          <span className="text-muted text-xs uppercase">
            {t('manager.schedule.desiredDetailModal.reasonLabel')}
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
            {desiredShift.reason || t('manager.schedule.desiredDetailModal.noReason')}
          </div>
        </div>
        <div className="mt-3">
          <span className="text-muted text-xs mr-2">
            {t('manager.schedule.desiredDetailModal.statusLabel')}
          </span>
          <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.text}</span>
        </div>
      </div>
    </Modal>
  );
};

export default DesiredShiftDetailModal;
