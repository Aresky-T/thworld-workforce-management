import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import apis from '@/apis';

export const ForgotPasswordPage = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    try {
      await apis.auth.forgotPassword(email);
      setSubmitted(true);
    } catch (error: any) {
      toast.error(error.error?.message || error.message || t('auth.forgotPassword.requestError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-overlay">
      <div className="admin-login-card">
        <h2>{t('auth.forgotPassword.title')}</h2>
        {!submitted ? (
          <form onSubmit={handleSubmit}>
            <p className="text-muted mb-4" style={{ fontSize: '0.9rem', lineHeight: '1.5' }}>
              {t('auth.forgotPassword.description')}
            </p>
            <div className="form-item">
              <label htmlFor="forgotEmail">{t('auth.forgotPassword.emailLabel')}</label>
              <input
                type="email"
                id="forgotEmail"
                required
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.forgotPassword.emailPlaceholder')}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
              <button type="submit" disabled={loading} className="btn btn-primary">
                {loading ? t('auth.forgotPassword.sending') : t('auth.forgotPassword.submit')}
              </button>
              <button
                type="button"
                disabled={loading}
                className="btn btn-secondary"
                onClick={() => navigate('/login')}
              >
                {t('auth.forgotPassword.backToLogin')}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <div className="alert alert-success mb-4" style={{ borderRadius: '8px', padding: '1rem' }}>
              <p style={{ margin: 0 }}>
                {t('auth.forgotPassword.successMessagePart1')}<strong>{email}</strong>{t('auth.forgotPassword.successMessagePart2')}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => navigate('/login')}
            >
              {t('auth.forgotPassword.backToLogin')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
