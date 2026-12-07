import React, { useEffect, useMemo, useState } from 'react';
import type { StaffDetails } from '@/types/staff.types';
import apis from '@/apis';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import showConfirm from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import CommonForm, { type FormFieldConfig } from '@/components/common/CommonForm';
import useForm from '@/hooks/useForm';

interface StaffAccountForm {
  username: string;
  email: string;
}

const StaffAccountTab: React.FC<{
  staffDetails: StaffDetails | null;
  refetchStaffDetails: () => void;
}> = ({ staffDetails, refetchStaffDetails }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Form states - Account
  const [accountUsername, setAccountUsername] = useState('');
  const [accountEmail, setAccountEmail] = useState('');

  // Fetch user account details from auth service
  const { data: staffAccountRes, isLoading: isLoadingStaffAccount } = useQuery({
    queryKey: ['staffAccountDetails', staffDetails?.accountId],
    queryFn: () => apis.auth.getUserById(staffDetails?.accountId || ''),
    enabled: !!staffDetails?.accountId,
  });
  const staffAccount = staffAccountRes?.data?.data;

  const form = useForm<StaffAccountForm>({
    initialValues: {
      username: staffAccount?.username || staffDetails?.code || '',
      email: staffAccount?.email || staffDetails?.email || '',
    },
    onSubmit: ({ username, email }) => {
      if (!staffDetails?.id) {
        toast.error(t('admin.staff.account.idNotExist'));
        return;
      }

      if (!username || !email) {
        toast.error(t('admin.staff.account.validationError'));
        return;
      }
      createAccountMutation.mutate({
        staffId: staffDetails?.id,
        data: { username: accountUsername, email: accountEmail },
      });
    },
  });

  const fields = useMemo<FormFieldConfig<StaffAccountForm>[]>(
    () => [
      {
        name: 'username',
        label: t('admin.staff.account.usernameLabel'),
        placeholder: t('admin.staff.account.usernamePlaceholder'),
        hint: t('admin.staff.account.usernameHint'),
        rules: [{ rule: 'REQUIRED' }],
        readOnly: true,
        disabled: true,
      },
      {
        name: 'email',
        label: t('admin.staff.account.emailLabel'),
        placeholder: t('admin.staff.account.emailPlaceholder'),
        hint: t('admin.staff.account.emailHint'),
        readOnly: true,
        disabled: true,
        rules: [{ rule: 'REQUIRED' }, { rule: 'EMAIL' }],
      },
    ],
    [t]
  );

  // Account Mutations
  const createAccountMutation = useMutation({
    mutationFn: ({
      staffId,
      data,
    }: {
      staffId: string;
      data: { username: string; email: string };
    }) => apis.common.createStaffAccount(staffId, data),
    onSuccess: () => {
      toast.success(t('admin.staff.account.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['adminStaffsList'] });
      if (staffDetails) refetchStaffDetails();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.staff.account.createError');
      toast.error(`${t('admin.staff.account.createFailed')}: ${errorMsg}`);
    },
  });

  const sendOnboardEmailMutation = useMutation({
    mutationFn: (accountId: string) => apis.auth.sendOnboardEmail(accountId),
    onSuccess: () => {
      toast.success(t('admin.staff.account.sendEmailSuccess'));
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        t('admin.staff.account.sendEmailError');
      toast.error(`${t('admin.staff.account.sendEmailFailed')}: ${errorMsg}`);
    },
  });

  const regeneratePasswordMutation = useMutation({
    mutationFn: (accountId: string) => apis.auth.regeneratePassword(accountId),
    onSuccess: (data: any) => {
      const newPassword = data?.data?.data || data?.data;
      showConfirm(t('admin.staff.account.regeneratePasswordConfirmText', { newPassword }), {
        title: t('admin.staff.account.regeneratePasswordConfirmTitle'),
        confirmText: t('admin.staff.account.copiedBtn'),
        cancelText: t('admin.staff.account.closeBtn'),
        type: 'info',
      });
      toast.success(t('admin.staff.account.regeneratePasswordSuccess'));
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        t('admin.staff.account.regeneratePasswordError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  useEffect(() => {
    (function () {
      setAccountEmail(staffDetails?.email || '');
      setAccountUsername(staffDetails?.code || '');
    })();
  }, [staffDetails]);

  return (
    <div>
      {!staffDetails?.accountId ? (
        <>
          <div
            className="alert alert-warning mb-3"
            style={{
              padding: '0.75rem 1.25rem',
              borderRadius: '6px',
              fontSize: '0.9rem',
            }}
          >
            {t('admin.staff.account.noAccountAlert')}
          </div>
          <CommonForm<StaffAccountForm>
            id="staffDetailsAccountFormId"
            form={form}
            fields={fields}
          />
          <div
            className="modal-footer mt-4 pt-3 border-top"
            style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}
          >
            <button
              type="submit"
              disabled={createAccountMutation.isPending}
              className="btn btn-primary"
            >
              {createAccountMutation.isPending
                ? t('admin.staff.account.creating')
                : t('admin.staff.account.createBtn')}
            </button>
          </div>
        </>
      ) : (
        <div>
          {isLoadingStaffAccount ? (
            <div className="text-center py-4 text-muted">{t('admin.staff.account.loading')}</div>
          ) : !staffAccount ? (
            <div className="text-center py-4 text-danger">{t('admin.staff.account.loadError')}</div>
          ) : (
            <div className="account-details">
              <div
                className="info-box-styled mb-4"
                style={{
                  background: 'var(--bg-panel)',
                  padding: '1.25rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                }}
              >
                <h4
                  style={{
                    fontSize: '1rem',
                    fontWeight: 600,
                    marginBottom: '1rem',
                    color: 'var(--text-primary)',
                  }}
                >
                  {t('admin.staff.account.infoTitle')}
                </h4>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '150px 1fr',
                    gap: '0.75rem',
                    fontSize: '0.9rem',
                  }}
                >
                  <div className="text-muted">{t('admin.staff.account.usernameInfo')}</div>
                  <div className="fw-semibold" style={{ color: 'var(--text-primary)' }}>
                    {staffAccount.username}
                  </div>

                  <div className="text-muted">{t('admin.staff.account.emailInfo')}</div>
                  <div style={{ color: 'var(--text-primary)' }}>{staffAccount.email}</div>

                  <div className="text-muted">{t('admin.staff.account.statusInfo')}</div>
                  <div>
                    <span
                      className={`badge ${
                        staffAccount.status === 'A' ? 'badge-success' : 'badge-error'
                      }`}
                    >
                      {staffAccount.status === 'A'
                        ? t('common.status.active')
                        : t('admin.staff.account.status.locked')}
                    </span>
                  </div>

                  <div className="text-muted">{t('admin.staff.account.groupsInfo')}</div>
                  <div>
                    {staffAccount.groups && staffAccount.groups.length > 0 ? (
                      <div className="d-flex flex-wrap gap-1">
                        {staffAccount.groups.map((g: any) => (
                          <span key={g.id} className="badge bg-secondary" title={g.code}>
                            {g.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted italic">{t('admin.staff.account.noGroups')}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 border-top pt-3">
                <button
                  type="button"
                  onClick={async () => {
                    if (staffDetails.accountId) {
                      const confirm = await showConfirm(
                        t('admin.staff.account.regeneratePasswordConfirm'),
                        {
                          title: t('admin.staff.account.regeneratePasswordConfirmTitle'),
                          confirmText: t('admin.staff.account.regeneratePasswordConfirmBtn'),
                          cancelText: t('common.action.cancel'),
                          type: 'warning',
                        }
                      );
                      if (confirm) {
                        regeneratePasswordMutation.mutate(staffDetails.accountId);
                      }
                    }
                  }}
                  disabled={regeneratePasswordMutation.isPending}
                  className="btn btn-danger d-flex align-items-center gap-1"
                >
                  {regeneratePasswordMutation.isPending
                    ? t('admin.staff.account.sending')
                    : t('admin.staff.account.regeneratePasswordBtn')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    staffDetails.accountId &&
                    sendOnboardEmailMutation.mutate(staffDetails.accountId)
                  }
                  disabled={sendOnboardEmailMutation.isPending}
                  className="btn btn-outline d-flex align-items-center gap-1"
                >
                  {sendOnboardEmailMutation.isPending
                    ? t('admin.staff.account.sending')
                    : t('admin.staff.account.resendMailBtn')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StaffAccountTab;
