import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/useAuthStore';
import apis from '@/apis';
import { useCompleteLogin } from '@/features/auth/hooks/useCompleteLogin';
import { Info } from 'lucide-react';

export const LoginPage = () => {
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const setPendingChangePassword = useAuthStore((state) => state.setPendingChangePassword);
  const setPendingSelectRole = useAuthStore((state) => state.setPendingSelectRole);
  const { isAuthenticated } = useAuthStore();
  const { completeLogin } = useCompleteLogin();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 1. Call sign-in microservice API
      const signinRes = await apis.auth.signin({ username, password });
      const data = signinRes.data.data;

      if (!data) {
        throw new Error(t('auth.login.noServerResponse'));
      }

      // Case 1: First login -> must change password
      if (data.nextAction === 'CHANGE_PASSWORD') {
        setPendingChangePassword(username);
        toast(t('auth.login.firstLoginChangePassword'), {
          icon: <Info size={18} style={{ color: 'var(--primary-text)' }} aria-hidden="true" />,
        });
        navigate('/change-password');
        return;
      }

      // Case 2a: Multiple roles -> must select a role
      if (data.nextAction === 'SELECT_ROLE') {
        setPendingSelectRole(username, data.roles || []);
        toast(t('auth.login.selectRolePrompt'), {
          icon: <Info size={18} style={{ color: 'var(--primary-text)' }} aria-hidden="true" />,
        });
        navigate('/select-role');
        return;
      }

      // Case 2b: Single role -> complete login immediately
      if (data.accessToken) {
        await completeLogin(data.accessToken, username, data.activeRole);
        return;
      }

      throw new Error(t('auth.login.invalidServerData'));
    } catch (error: any) {
      toast.error(error.error?.message || error.message || t('auth.login.connectionError'));
      await apis.auth.logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  return (
    <div className="admin-login-overlay">
      <div className="admin-login-card">
        <h2>{t('auth.login.title')}</h2>
        <form className="d-flex gap-4" onSubmit={handleSubmit} id="loginForm">
          <div className="form-item">
            <label htmlFor="loginUsername">{t('auth.login.username')}</label>
            <input
              type="text"
              id="loginUsername"
              required
              disabled={loading}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              placeholder={t('auth.login.usernamePlaceholder')}
            />
          </div>
          <div className="form-item">
            <label htmlFor="loginPassword">{t('auth.login.password')}</label>
            <input
              type="password"
              id="loginPassword"
              required
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder={t('auth.login.passwordPlaceholder')}
            />
            <div style={{ textAlign: 'right', marginTop: '0.5rem' }}>
              <a
                href="/forgot-password"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/forgot-password');
                }}
                style={{
                  fontSize: '0.85rem',
                  color: 'var(--primary-text)',
                  textDecoration: 'none',
                }}
              >
                {t('auth.login.forgotPassword')}
              </a>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? t('common.processing') : t('auth.login.submit')}
          </button>
        </form>
      </div>
    </div>
  );
};
