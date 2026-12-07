import React from 'react';
import { AlertTriangle, Calendar, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/common/Modal';

interface ScheduleWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  pendingLeavesCount: number;
  pendingDesiredCount: number;
  onViewLeaves: () => void;
  onViewDesired: () => void;
}

export const ScheduleWarningModal: React.FC<ScheduleWarningModalProps> = ({
  isOpen,
  onClose,
  pendingLeavesCount,
  pendingDesiredCount,
  onViewLeaves,
  onViewDesired,
}) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('manager.schedule.warningModal.title')}
      size="md"
      readOnly={true}
      closeOnOverlayClick={true}
      closeText={t('manager.schedule.warningModal.closeBtn')}
    >
      <div style={{ paddingTop: '0.5rem' }}>
        <div
          className="glass-panel p-4 mb-4"
          style={{
            background: 'rgba(239, 68, 68, 0.08)',
            borderRadius: '12px',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1rem',
          }}
        >
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.2)',
              color: '#f87171',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <AlertTriangle style={{ width: '20px', height: '20px' }} />
          </div>
          <div>
            <h4
              style={{
                color: '#f87171',
                margin: '0 0 0.5rem 0',
                fontWeight: 600,
                fontSize: '1.05rem',
              }}
            >
              {t('manager.schedule.warningModal.header')}
            </h4>
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5, color: '#727272' }}>
              {t('manager.schedule.warningModal.subHeader')}
            </p>
          </div>
        </div>

        <div
          className="pending-requests-summary"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            marginBottom: '1.5rem',
          }}
        >
          {/* Leave requests row */}
          {pendingLeavesCount > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                padding: '1rem',
                borderRadius: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    background: 'rgba(79, 70, 229, 0.15)',
                    color: '#818cf8',
                    borderRadius: '8px',
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Calendar style={{ width: '18px', height: '18px' }} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#818cf8' }}>
                    {t('manager.schedule.warningModal.leaveTitle')}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#727272' }}>
                    {t('manager.schedule.warningModal.leaveSub', { count: pendingLeavesCount })}
                  </div>
                </div>
              </div>
              <button type="button" onClick={onViewLeaves} className="btn btn-outline btn-sm">
                {t('manager.schedule.warningModal.detailBtn')}
              </button>
            </div>
          )}

          {/* Desired shift row */}
          {pendingDesiredCount > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                padding: '1rem',
                borderRadius: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    background: 'rgba(245, 158, 11, 0.15)',
                    color: '#fbbf24',
                    borderRadius: '8px',
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Star style={{ width: '18px', height: '18px' }} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#fbbf24' }}>
                    {t('manager.schedule.warningModal.desiredTitle')}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#727272' }}>
                    {t('manager.schedule.warningModal.desiredSub', { count: pendingDesiredCount })}
                  </div>
                </div>
              </div>
              <button type="button" onClick={onViewDesired} className="btn btn-outline btn-sm">
                {t('manager.schedule.warningModal.detailBtn')}
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default ScheduleWarningModal;
