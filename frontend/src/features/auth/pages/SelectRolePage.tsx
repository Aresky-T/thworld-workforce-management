import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/useAuthStore';
import apis from '@/apis';
import { useCompleteLogin } from '@/features/auth/hooks/useCompleteLogin';
import { Shield, Users, User, ArrowLeft, Check } from 'lucide-react';

export const SelectRolePage = () => {
  const { t } = useTranslation();
  const { pendingUsername, pendingAction, pendingRoles, clearPendingState } = useAuthStore();
  const navigate = useNavigate();
  const { completeLogin } = useCompleteLogin();

  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (
      pendingAction !== 'SELECT_ROLE' ||
      !pendingUsername ||
      !pendingRoles ||
      pendingRoles.length === 0
    ) {
      navigate('/login', { replace: true });
    }
  }, [pendingAction, pendingUsername, pendingRoles, navigate]);

  if (pendingAction !== 'SELECT_ROLE' || !pendingUsername || !pendingRoles) {
    return null;
  }

  const getRoleIcon = (code: string) => {
    const c = code.toUpperCase();
    if (c.includes('ADMIN')) {
      return <Shield className="role-icon" size={24} />;
    }

    if (c.includes('SUP') || c.includes('SM') || c.includes('MANAGER')) {
      return <Users className="role-icon" size={24} />;
    }

    return <User className="role-icon" size={24} />;
  };

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!selectedRole) {
      toast.error(t('auth.selectRole.validationError'));
      return;
    }

    setLoading(true);
    try {
      const res = await apis.auth.selectRole({ role: selectedRole });
      const data = res.data.data;

      if (data?.accessToken) {
        await completeLogin(data.accessToken, pendingUsername, selectedRole);
        return;
      }

      throw new Error(t('auth.selectRole.invalidServerData'));
    } catch (error: any) {
      toast.error(error.error?.message || error.message || t('auth.selectRole.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = async () => {
    setLoading(true);
    try {
      await apis.auth.logout();
    } catch (err) {
      console.warn('Silent logout error on abort', err);
    } finally {
      clearPendingState();
      setLoading(false);
      navigate('/login');
    }
  };

  return (
    <div className="admin-login-overlay">
      <div className="admin-login-card select-role-card">
        <button className="btn-back" onClick={handleBackToLogin} type="button" disabled={loading}>
          <ArrowLeft size={18} />
          <span>{t('auth.selectRole.backToLogin')}</span>
        </button>

        <h2 className="gradient-text">{t('auth.selectRole.title')}</h2>
        <p className="auth-subtitle">{t('auth.selectRole.description')}</p>

        <form onSubmit={handleSubmit}>
          <div className="role-card-grid">
            {pendingRoles.map((role) => {
              const roleCode = role.code;
              const isSelected = selectedRole === roleCode;
              return (
                <div
                  key={roleCode}
                  className={`role-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelectedRole(roleCode)}
                  onDoubleClick={() => {
                    setSelectedRole(roleCode);
                    handleSubmit();
                  }}
                >
                  <div className="role-card-content">
                    {getRoleIcon(roleCode)}
                    <div className="role-info-text">
                      <span className="role-name">{role.name}</span>
                      <span className="role-code">({roleCode})</span>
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
            disabled={loading || !selectedRole}
            className="btn btn-primary btn-submit-role"
          >
            {loading ? t('auth.selectRole.processing') : t('auth.selectRole.submit')}
          </button>
        </form>
      </div>
    </div>
  );
};
