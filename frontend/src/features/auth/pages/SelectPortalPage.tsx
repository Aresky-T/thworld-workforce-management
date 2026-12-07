import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/useAuthStore';
import { useMenuStore } from '@/store/useMenuStore';
import apis from '@/apis';
import { ArrowLeft, Check, LayoutGrid } from 'lucide-react';
import { closeSSEConnection } from '@/sse';

export const SelectPortalPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userInfo, logout } = useAuthStore();
  const { permittedPortals, config, activePortalCode, setActivePortalCode, clearMenu } =
  useMenuStore();

  const [selectedPortal, setSelectedPortal] = useState<string | null>(activePortalCode);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e?: React.SubmitEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (!selectedPortal) {
      toast.error(t('auth.selectPortal.validationError', 'Vui lòng chọn portal để tiếp tục.'));
      return;
    }

    const portal = config.find((p) => p.code === selectedPortal);
    if (!portal) {
      toast.error(t('auth.selectPortal.invalidPortal', 'Portal được chọn không hợp lệ.'));
      return;
    }

    setActivePortalCode(portal.code);
    toast.success(
      t('auth.selectPortal.switchSuccess', `Đã chuyển sang portal: ${t(portal.labelKey)}`)
    );
    navigate(portal.basePath, { replace: true });
  };

  const handleBackToLogin = async () => {
    setLoading(true);
    try {
      await apis.auth.logout();
      if (userInfo?.username) {
        closeSSEConnection(userInfo.username);
      }
    } catch (err) {
      console.warn('Silent logout error on abort', err);
    } finally {
      clearMenu();
      logout();
      setLoading(false);
      navigate('/login');
    }
  };

  useEffect(() => {
    // If only 1 portal available, select it automatically and navigate
    if (JSON.stringify(permittedPortals) !== '{}' && Object.keys(permittedPortals).length === 1) {
      const singlePortalCode = Object.keys(permittedPortals)[0];
      const singlePortal = config.find((p) => p.code === singlePortalCode);
      if (singlePortal) {
        setActivePortalCode(singlePortal.code);
        navigate(singlePortal.basePath, { replace: true });
      }
    }
  }, [config, permittedPortals, setActivePortalCode, navigate]);

  return (
    <div className="admin-login-overlay">
      <div className="admin-login-card select-role-card">
        <button className="btn-back" onClick={handleBackToLogin} type="button" disabled={loading}>
          <ArrowLeft size={18} />
          <span>{t('auth.selectRole.backToLogin', 'Đăng xuất')}</span>
        </button>

        <h2 className="gradient-text">{t('auth.selectPortal.title', 'Chọn Portal Làm Việc')}</h2>
        <p className="auth-subtitle">
          {t(
            'auth.selectPortal.description',
            'Bạn có quyền truy cập vào nhiều portal. Vui lòng chọn portal muốn sử dụng.'
          )}
        </p>

        {JSON.stringify(permittedPortals) === '{}' ? (
          <div className="text-center py-4">
            <p style={{ color: 'var(--text-muted)' }}>
              {t(
                'auth.selectPortal.noPortals',
                'Tài khoản chưa được phân quyền truy cập portal nào.'
              )}
            </p>
            <button onClick={handleBackToLogin} className="btn btn-secondary mt-3">
              {t('auth.selectRole.backToLogin', 'Quay lại đăng nhập')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="role-card-grid">
              {Object.keys(permittedPortals).map((portalCode) => {
                const portal = config.find((p) => p.code === portalCode);
                if (!portal) return null;

                const isSelected = selectedPortal === portalCode;
                const IconComp = portal.icon || LayoutGrid;

                return (
                  <div
                    key={portalCode}
                    className={`role-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedPortal(portalCode)}
                    onDoubleClick={() => {
                      setSelectedPortal(portalCode);
                      handleSubmit();
                    }}
                  >
                    <div className="role-card-content">
                      <IconComp className="role-icon" size={24} />
                      <div className="role-info-text">
                        <span className="role-name">{t(portal.labelKey)}</span>
                        <span className="role-code">({portal.basePath})</span>
                      </div>
                    </div>
                    {isSelected && (
                      <div className="selected-badge">
                        <Check size={14} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={loading || !selectedPortal}
              className="btn btn-primary btn-submit-role mt-4"
            >
              {loading
                ? t('common.loading', 'Đang xử lý...')
                : t('auth.selectPortal.submit', 'Truy Cập Portal')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default SelectPortalPage;
