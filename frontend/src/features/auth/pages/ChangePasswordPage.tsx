import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/useAuthStore';
import apis from '@/apis';
import { useCompleteLogin } from '@/features/auth/hooks/useCompleteLogin';
import { Lock, Eye, EyeOff, Check, X, ArrowLeft, AlertCircle } from 'lucide-react';

export const ChangePasswordPage = () => {
  const { t } = useTranslation();
  const {
    pendingUsername,
    pendingAction,
    setPendingSelectRole,
    clearPendingState,
    isAuthenticated,
  } = useAuthStore();
  const navigate = useNavigate();
  const { completeLogin } = useCompleteLogin();

  const isFirstLogin = pendingAction === 'CHANGE_PASSWORD' && !!pendingUsername;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isFirstLogin && !isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isFirstLogin, isAuthenticated, navigate]);

  if (!isFirstLogin && !isAuthenticated) {
    return null;
  }

  const isMinLength = newPassword.length >= 8;
  const isMatching = newPassword === confirmPassword && confirmPassword.length > 0;
  const isValid = isMinLength && isMatching && (isFirstLogin ? true : currentPassword.length > 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) {
      toast.error(t('auth.changePassword.validationError'));
      return;
    }

    setLoading(true);
    try {
      if (isFirstLogin) {
        const res = await apis.auth.firstLoginChangePassword({
          username: pendingUsername || '',
          newPassword,
          confirmPassword,
        });

        const data = res.data.data;

        // Case 1: Multiple roles after password change
        if (data?.nextAction === 'SELECT_ROLE') {
          setPendingSelectRole(pendingUsername || '', data.roles || []);
          navigate('/select-role');
          return;
        }

        // Case 2: Access token received
        if (data?.accessToken) {
          await completeLogin(data.accessToken, pendingUsername || '');
          return;
        }

        throw new Error(t('auth.changePassword.invalidServerData'));
      } else {
        await apis.auth.changePassword({
          currentPassword,
          newPassword,
          confirmPassword,
        });

        useAuthStore.getState().logout();
        toast.success(t('auth.changePassword.success'));
        navigate('/login', { replace: true });
      }
    } catch (error: any) {
      toast.error(error.error?.message || error.message || t('auth.changePassword.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (isFirstLogin) {
      clearPendingState();
      navigate('/login');
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="admin-login-overlay">
      <div className="admin-login-card change-password-card">
        <button className="btn-back" onClick={handleBack} type="button">
          <ArrowLeft size={18} />
          <span>
            {isFirstLogin
              ? t('auth.changePassword.backToLogin')
              : t('auth.changePassword.backToHome')}
          </span>
        </button>

        <h2 className="gradient-text">{t('auth.changePassword.title')}</h2>

        {isFirstLogin && (
          <div className="auth-info-message">
            <AlertCircle size={20} className="info-icon" />
            <p>{t('auth.changePassword.firstLoginInfo')}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="gap-3">
          {!isFirstLogin && (
            <div className="form-item">
              <label htmlFor="currentPassword">{t('auth.changePassword.currentPassword')}</label>
              <div className="password-input-wrapper">
                <Lock className="input-icon-left" size={18} />
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  id="currentPassword"
                  required
                  disabled={loading}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={t('auth.changePassword.currentPasswordPlaceholder')}
                />
                <button
                  type="button"
                  className="input-icon-right"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  tabIndex={-1}
                >
                  {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          )}

          <div className="form-item">
            <label htmlFor="newPassword">{t('auth.changePassword.newPassword')}</label>
            <div className="password-input-wrapper">
              <Lock className="input-icon-left" size={18} />
              <input
                type={showNewPassword ? 'text' : 'password'}
                id="newPassword"
                required
                disabled={loading}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('auth.changePassword.newPasswordPlaceholder')}
              />
              <button
                type="button"
                className="input-icon-right"
                onClick={() => setShowNewPassword(!showNewPassword)}
                tabIndex={-1}
              >
                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-item">
            <label htmlFor="confirmPassword">{t('auth.changePassword.confirmPassword')}</label>
            <div className="password-input-wrapper">
              <Lock className="input-icon-left" size={18} />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                required
                disabled={loading}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('auth.changePassword.confirmPasswordPlaceholder')}
              />
              <button
                type="button"
                className="input-icon-right"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                tabIndex={-1}
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="password-validation-list">
            <div className={`validation-item ${isMinLength ? 'valid' : 'invalid'}`}>
              {isMinLength ? <Check size={16} /> : <X size={16} />}
              <span>{t('auth.changePassword.minLengthValidation')}</span>
            </div>
            <div className={`validation-item ${isMatching ? 'valid' : 'invalid'}`}>
              {isMatching ? <Check size={16} /> : <X size={16} />}
              <span>{t('auth.changePassword.matchingValidation')}</span>
            </div>
          </div>

          <button type="submit" disabled={loading || !isValid} className="btn btn-primary">
            {loading ? t('auth.changePassword.updating') : t('auth.changePassword.submit')}
          </button>
        </form>
      </div>
    </div>
  );
};
