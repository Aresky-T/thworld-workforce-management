import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import apis from '@/apis';

export const ResetPasswordPage = () => {
  const { t } = useTranslation();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [token, setToken] = useState('');

  useEffect(() => {
    (function () {
      const params = new URLSearchParams(location.search);
      const urlToken = params.get('token');
      if (urlToken) {
        setToken(urlToken);
      } else {
        toast.error(t('auth.resetPassword.invalidToken'));
        navigate('/login');
      }
    })();
  }, [location, navigate, t]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error(t('auth.resetPassword.passwordMinLength'));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t('auth.resetPassword.passwordMismatch'));
      return;
    }

    setLoading(true);
    try {
      await apis.auth.resetPassword({ token, newPassword, confirmPassword });
      toast.success(t('auth.resetPassword.success'));
      navigate('/login');
    } catch (error: any) {
      toast.error(error.error?.message || error.message || t('auth.resetPassword.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-overlay">
      <div className="admin-login-card">
        <h2>{t('auth.resetPassword.title')}</h2>
        <form onSubmit={handleSubmit}>
          <fieldset
            className="d-flex flex-column gap-3"
            style={{ border: 'none', padding: 0, margin: 0 }}
          >
            <div className="form-item">
              <label htmlFor="newPassword">{t('auth.resetPassword.newPassword')}</label>
              <input
                type="password"
                id="newPassword"
                required
                disabled={loading}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('auth.resetPassword.passwordPlaceholder')}
              />
            </div>
            <div className="form-item">
              <label htmlFor="confirmPassword">{t('auth.resetPassword.confirmPassword')}</label>
              <input
                type="password"
                id="confirmPassword"
                required
                disabled={loading}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('auth.resetPassword.confirmPasswordPlaceholder')}
              />
            </div>
          </fieldset>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ marginTop: '1.5rem' }}
          >
            {loading ? t('common.processing') : t('common.confirm')}
          </button>
        </form>
      </div>
    </div>
  );
};
