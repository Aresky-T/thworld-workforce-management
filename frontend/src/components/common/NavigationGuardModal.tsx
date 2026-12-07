import React, { useState, useEffect } from 'react';
import { useBlocker } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useNavigationGuard } from '@/store/useNavigationGuardStore';
import { useTranslation } from 'react-i18next';

export const NavigationGuardModal: React.FC = () => {
  const { t } = useTranslation();
  const { isAnyGuardDirty, getDirtyGuards, executeLeaveHandlers } = useNavigationGuard();
  const [isProcessing, setIsProcessing] = useState(false);

  // Intercept route changes when any guard is dirty
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    return isAnyGuardDirty() && currentLocation.pathname !== nextLocation.pathname;
  });

  // Handle browser tab close / refresh (beforeunload & pagehide)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isAnyGuardDirty()) {
        e.preventDefault();
        e.returnValue = ''; // Trình duyệt hiển thị native alert mặc định của OS/Browser
        return '';
      }
    };

    // Khi người dùng bấm "Rời khỏi" trên native alert của trình duyệt, pagehide sẽ kích hoạt ngay trước khi tab đóng
    const handlePageHide = () => {
      if (isAnyGuardDirty()) {
        executeLeaveHandlers();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [isAnyGuardDirty, executeLeaveHandlers]);

  if (blocker.state !== 'blocked') {
    return null;
  }

  const dirtyGuards = getDirtyGuards();
  const customMessage = dirtyGuards.find((g) => g.message)?.message;
  const displayMessage =
    customMessage ||
    t(
      'navigationGuard.defaultMessage',
      'Bạn có dữ liệu chưa lưu hoặc tác vụ đang thực thi. Nếu rời khỏi, dữ liệu hoặc tác vụ có thể bị hủy.'
    );

  const handleConfirmLeave = async () => {
    setIsProcessing(true);
    try {
      await executeLeaveHandlers();
    } catch (error) {
      console.error('Error executing leave handlers:', error);
    } finally {
      setIsProcessing(false);
      blocker.proceed();
    }
  };

  const handleStay = () => {
    blocker.reset();
  };

  return (
    <div className="modal-overlay show" style={{ zIndex: 11000 }}>
      <div
        className="modal-container confirm-modal-container glass-panel"
        style={{ maxWidth: '440px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-icon-container">
          <span className="confirm-icon confirm-icon-warning">
            <AlertTriangle style={{ width: 32, height: 32 }} />
          </span>
        </div>
        <h3
          style={{
            fontSize: '1.2rem',
            fontWeight: 700,
            marginBottom: '0.5rem',
            color: 'var(--text-main)',
            textAlign: 'center',
          }}
        >
          {t('navigationGuard.title', 'Cảnh báo rời trang')}
        </h3>
        <p
          style={{
            color: 'var(--text-muted)',
            fontSize: '0.9rem',
            lineHeight: 1.5,
            marginBottom: '1.5rem',
            wordBreak: 'break-word',
            textAlign: 'center',
          }}
        >
          {displayMessage}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', width: '100%' }}>
          <button
            className="btn btn-secondary"
            style={{ flex: 1, padding: '0.6rem 1rem', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}
            onClick={handleStay}
            disabled={isProcessing}
          >
            {t('navigationGuard.stay', 'Ở lại')}
          </button>
          <button
            className="btn btn-danger"
            style={{ flex: 1, padding: '0.6rem 1rem', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}
            onClick={handleConfirmLeave}
            disabled={isProcessing}
          >
            {isProcessing
              ? t('navigationGuard.processing', 'Đang xử lý...')
              : t('navigationGuard.leave', 'Rời khỏi')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default NavigationGuardModal;
