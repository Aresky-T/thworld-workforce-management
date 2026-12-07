import React, { useState } from 'react';
import { Play, Sparkles, X } from 'lucide-react';
import { useNotificationStore } from '../../../store/useNotificationStore';
import { type NotificationDTO } from '../types/notification.types';

export const NotificationSimulator: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<string>('SCHEDULE');
  const [customTitle, setCustomTitle] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const { receiveMockNotification } = useNotificationStore();

  const handleSimulate = () => {
    const custom: Partial<NotificationDTO> = {
      entityType: type,
    };
    if (customTitle.trim()) {
      custom.title = customTitle.trim();
    }
    if (customMessage.trim()) {
      custom.message = customMessage.trim();
    }

    receiveMockNotification(custom);
    setCustomTitle('');
    setCustomMessage('');
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 9999,
          background: 'var(--primary)',
          color: 'white',
          border: 'none',
          padding: '12px 18px',
          borderRadius: '30px',
          boxShadow: '0 8px 20px rgba(79, 70, 229, 0.4)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '12px',
          fontWeight: 600,
          letterSpacing: '0.5px',
          transition: 'all 0.2s',
        }}
      >
        <Sparkles size={16} />
        <span>GIẢ LẬP THÔNG BÁO</span>
      </button>
    );
  }

  return (
    <div className="notification-simulator">
      <div className="notification-simulator-header">
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={14} style={{ color: 'var(--primary)' }} />
          Bộ giả lập thông báo
        </span>
        <button
          onClick={() => setIsOpen(false)}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: 2,
          }}
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
        <div>
          <label
            style={{
              fontSize: '10px',
              color: 'var(--text-muted)',
              marginBottom: '4px',
              display: 'block',
            }}
          >
            Loại thông báo
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            style={{
              width: '100%',
              fontSize: '12px',
              padding: '6px',
              background: 'rgba(0,0,0,0.4)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'white',
              borderRadius: '6px',
            }}
          >
            <option value="SCHEDULE">Lịch làm việc (SCHEDULE)</option>
            <option value="LEAVE">Yêu cầu nghỉ phép (LEAVE)</option>
            <option value="SWAP">Yêu cầu đổi ca (SWAP)</option>
            <option value="GENERAL">Thông báo chung (GENERAL)</option>
          </select>
        </div>

        <div>
          <label
            style={{
              fontSize: '10px',
              color: 'var(--text-muted)',
              marginBottom: '4px',
              display: 'block',
            }}
          >
            Tiêu đề (Tùy chọn)
          </label>
          <input
            type="text"
            placeholder="Để trống để lấy tiêu đề mẫu"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            style={{
              width: '100%',
              fontSize: '12px',
              padding: '6px',
              background: 'rgba(0,0,0,0.4)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'white',
              borderRadius: '6px',
            }}
          />
        </div>

        <div>
          <label
            style={{
              fontSize: '10px',
              color: 'var(--text-muted)',
              marginBottom: '4px',
              display: 'block',
            }}
          >
            Nội dung (Tùy chọn)
          </label>
          <textarea
            placeholder="Để trống để lấy nội dung mẫu"
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            rows={2}
            style={{
              width: '100%',
              fontSize: '12px',
              padding: '6px',
              background: 'rgba(0,0,0,0.4)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'white',
              borderRadius: '6px',
              resize: 'none',
            }}
          />
        </div>

        <button
          onClick={handleSimulate}
          style={{
            width: '100%',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            padding: '8px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            marginTop: '4px',
          }}
        >
          <Play size={12} fill="currentColor" />
          Gửi thông báo giả lập
        </button>
      </div>
    </div>
  );
};
