import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AlertTriangle, AlertCircle, Info as InfoIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info' | 'primary';
}

interface ConfirmModalProps extends ConfirmOptions {
  message: string;
  onClose: (result: boolean) => void;
}

const ConfirmModalComponent: React.FC<ConfirmModalProps> = ({
  message,
  title,
  confirmText,
  cancelText,
  type = 'danger',
  onClose,
}) => {
  const [show, setShow] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    // Add show class after mount for animations/transitions
    const timer = setTimeout(() => setShow(true), 10);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = (result: boolean) => {
    setShow(false);
    setTimeout(() => {
      onClose(result);
    }, 300);
  };

  let Icon = AlertTriangle;
  let iconClass = 'confirm-icon-danger';
  let btnClass = 'btn-danger';

  if (type === 'warning') {
    title = t('confirmModal.warning.title');
    Icon = AlertCircle;
    iconClass = 'confirm-icon-warning';
    btnClass = 'btn-primary';
  } else if (type === 'info' || type === 'primary') {
    title = t('confirmModal.confirm.title');
    Icon = InfoIcon;
    iconClass = 'confirm-icon-info';
    btnClass = 'btn-primary';
  }

  return (
    <div
      className={`modal-overlay${show ? ' show' : ''}`}
      style={{ zIndex: 11000 }}
      onClick={() => handleClose(false)}
    >
      <div
        className="modal-container confirm-modal-container glass-panel"
        style={{ maxWidth: '400px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-icon-container">
          <span className={`confirm-icon ${iconClass}`}>
            <Icon style={{ width: 32, height: 32 }} />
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
          {title || t('confirmModal.title')}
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
          {message}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', width: '100%' }}>
          <button
            className="btn btn-secondary confirm-cancel-btn"
            style={{
              flex: 1,
              padding: '0.6rem 1rem',
              borderRadius: 8,
              fontWeight: 600,
              cursor: 'pointer',
            }}
            onClick={() => handleClose(false)}
          >
            {cancelText || t('confirmModal.cancelText')}
          </button>
          <button
            className={`btn ${btnClass} confirm-ok-btn`}
            style={{
              flex: 1,
              padding: '0.6rem 1rem',
              borderRadius: 8,
              fontWeight: 600,
              cursor: 'pointer',
            }}
            onClick={() => handleClose(true)}
          >
            {confirmText || t('confirmModal.confirmText')}
          </button>
        </div>
      </div>
    </div>
  );
};

export const showConfirm = (message: string, options: ConfirmOptions = {}): Promise<boolean> => {
  return new Promise((resolve) => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const root = createRoot(container);

    const cleanup = (result: boolean) => {
      root.unmount();
      container.remove();
      resolve(result);
    };

    root.render(<ConfirmModalComponent message={message} {...options} onClose={cleanup} />);
  });
};

export default showConfirm;
