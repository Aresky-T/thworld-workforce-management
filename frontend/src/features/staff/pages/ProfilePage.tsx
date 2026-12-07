import { useTranslation } from 'react-i18next';
import { useStaffStore } from '@/store/useStaffStore';
import { formatDateVi } from '@/utils/dateHelper';
import {
  User,
  ShieldCheck,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Briefcase,
  Building,
} from 'lucide-react';

export const ProfilePage = () => {
  const { t } = useTranslation();
  const { details: staff, isDetailLoading: staffLoading } = useStaffStore();
  const contracts = staff?.contracts || []; // Use contracts from staff details if available
  const activeContract = contracts.find((c: any) => c.status === 'A' || c.contractStatus === 'A');
  const isLoading = staffLoading;

  if (isLoading) {
    return (
      <div className="glass-panel text-center p-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">{t('staff.profile.loading')}</span>
        </div>
        <p className="mt-3 text-muted">{t('staff.profile.fetching')}</p>
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="glass-panel text-center p-5">
        <h3 className="text-danger">{t('staff.profile.notFound')}</h3>
        <p className="text-muted">{t('staff.profile.notFoundSub')}</p>
      </div>
    );
  }

  return (
    <div id="profileTab" className="tab-pane active">
      <div className="profile-info-grid">
        {/* Personal Details Card */}
        <div className="profile-section">
          <h3 className="profile-title">
            <User size={18} />
            <span>{t('staff.profile.personal')}</span>
          </h3>
          <div className="profile-row">
            <span className="profile-label">{t('staff.profile.code')}</span>
            <span className="profile-value">{staff.code || 'N/A'}</span>
          </div>
          <div className="profile-row">
            <span className="profile-label">{t('staff.profile.fullName')}</span>
            <span className="profile-value">{staff.fullName || 'N/A'}</span>
          </div>
          <div className="profile-row">
            <span className="profile-label">{t('staff.profile.email')}</span>
            <span
              className="profile-value"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Mail size={12} className="text-muted" /> {staff.email || 'N/A'}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">{t('staff.profile.phone')}</span>
            <span
              className="profile-value"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Phone size={12} className="text-muted" /> {staff.phone || 'N/A'}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">{t('staff.profile.gender')}</span>
            <span className="profile-value">
              {staff.gender === 'M'
                ? t('staff.profile.genderM')
                : staff.gender === 'F'
                  ? t('staff.profile.genderF')
                  : t('staff.profile.genderO')}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">{t('staff.profile.dob')}</span>
            <span
              className="profile-value"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Calendar size={12} className="text-muted" /> {formatDateVi(staff.dateOfBirth)}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">{t('staff.profile.address')}</span>
            <span
              className="profile-value"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <MapPin size={12} className="text-muted" /> {staff.address || 'N/A'}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">{t('staff.profile.position')}</span>
            <span
              className="profile-value"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Briefcase size={12} className="text-muted" /> {staff.position?.name || 'N/A'}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">{t('staff.profile.branch')}</span>
            <span
              className="profile-value"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Building size={12} className="text-muted" /> {staff.branch?.name || 'N/A'}
            </span>
          </div>
        </div>

        {/* Contract Details Card */}
        <div className="profile-section">
          <h3 className="profile-title">
            <ShieldCheck size={18} />
            <span>{t('staff.profile.contract')}</span>
          </h3>
          {activeContract ? (
            <>
              <div className="profile-row">
                <span className="profile-label">{t('staff.profile.contractType')}</span>
                <span className="profile-value fw-bold">
                  {activeContract.contractType === 'FULL_TIME'
                    ? t('staff.profile.fullTime')
                    : t('staff.profile.partTime')}
                </span>
              </div>
              <div className="profile-row">
                <span className="profile-label">{t('staff.profile.weeklyHours')}</span>
                <span className="profile-value fw-bold">
                  {t('staff.profile.hoursRange', {
                    min: activeContract.minHoursPerWeek,
                    max: activeContract.maxHoursPerWeek,
                  })}
                </span>
              </div>
              <div className="profile-row">
                <span className="profile-label">{t('staff.profile.effectiveFrom')}</span>
                <span className="profile-value">
                  {activeContract.effectiveFrom
                    ? formatDateVi(activeContract.effectiveFrom)
                    : 'N/A'}
                </span>
              </div>
              <div className="profile-row">
                <span className="profile-label">{t('staff.profile.effectiveTo')}</span>
                <span className="profile-value">
                  {activeContract.effectiveTo
                    ? formatDateVi(activeContract.effectiveTo)
                    : t('staff.profile.indefinite')}
                </span>
              </div>
              <div className="profile-row">
                <span className="profile-label">{t('staff.profile.status')}</span>
                <span className="profile-value">
                  <span
                    className="badge badge-success"
                    style={{ fontSize: '0.75rem', padding: '4px 8px', borderRadius: '6px' }}
                  >
                    {t('staff.profile.active')}
                  </span>
                </span>
              </div>
            </>
          ) : (
            <div
              className="text-center p-5 text-muted"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <ShieldCheck size={36} className="text-muted" style={{ opacity: 0.5 }} />
              <p className="mb-0 fw-semibold">{t('staff.profile.noContract')}</p>
              <small>{t('staff.profile.noContractSub')}</small>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default ProfilePage;
