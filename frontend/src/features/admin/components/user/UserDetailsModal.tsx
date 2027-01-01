import apis from '@/apis';
import Modal from '@/components/common/Modal';
import type { UserResponse } from '@/types/auth.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MonitorSmartphone } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import UserSessionsTab from './UserSessionsTab';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import { CommonForm, type FormFieldConfig } from '@/components/common/CommonForm';

type UserStatus = 'A' | 'D';

interface UserFormState {
  username: string;
  email: string;
  status: UserStatus;
}

const UserDetailsModal: React.FC<{
  isOpen: boolean;
  user: UserResponse | null;
  onClose: () => void;
}> = ({ isOpen, user, onClose }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Tab & Form states
  const [activeTab, setActiveTab] = useState<string>('general');
  const initialValues = useMemo<UserFormState>(
    () => ({
      username: user?.username || '',
      email: user?.email || '',
      status: (user?.status as UserStatus) || 'A',
    }),
    [user]
  );

  // Truy vấn danh sách thiết bị ngay khi mở modal để hiển thị số phiên đang active trên tên tab
  const {
    data: userDevicesRes,
    isLoading: isDevicesLoading,
    isFetching: isDevicesFetching,
    refetch: refetchDevices,
  } = useQuery({
    queryKey: ['adminUserDevices', user?.id || ''],
    queryFn: () => apis.auth.getUserDevices(user?.id || ''),
    enabled: isOpen && !!user?.id,
  });
  const devices = useMemo(() => userDevicesRes?.data?.data || [], [userDevicesRes]);

  const activeSessionsCount = useMemo(() => {
    return devices.filter((d) => d.hasActiveSession).length;
  }, [devices]);

  // Mutations
  // const createMutation = useMutation({
  //   mutationFn: (form: UserCreateForm) => apis.auth.createUser(form),
  //   onSuccess: () => {
  //     toast.success(t('admin.user.createSuccess'));
  //     queryClient.invalidateQueries({ queryKey: ['usersList'] });
  //     handleCloseModal();
  //   },
  //   onError: (err: any) => {
  //     const errorMsg =
  //       err.response?.data?.error?.message || err.message || t('admin.user.createError');
  //     toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
  //   },
  // });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.auth.updateUser(id, payload),
    onSuccess: () => {
      toast.success(t('admin.user.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['usersList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.user.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  // Handlers
  const handleCloseModal = () => {
    setActiveTab('general');
    onClose();
  };

  const form = useForm<UserFormState>({
    initialValues,
    onSubmit: ({ username, email, status }) => {
      if (!username || !email) {
        toast.error(t('admin.user.validationError'));
        return;
      }

      const payload: any = {
        status,
      };

      if (user?.id) {
        updateMutation.mutate({ id: user.id, payload });
      }
    },
  });

  const formGuard = useFormModalGuard<UserFormState>({
    guardId: 'user-details-modal-guard',
    form,
    onClose: () => {
      form.reset();
      setActiveTab('general');
      onClose();
    },
  });

  const fields = useMemo<FormFieldConfig<UserFormState>[]>(
    () => [
      {
        name: 'username',
        label: t('admin.user.username'),
        placeholder: t('admin.user.usernamePlaceholder'),
        rules: [{ rule: 'REQUIRED' }],
        disabled: !!user,
      },
      {
        name: 'email',
        label: t('admin.user.emailLabel'),
        placeholder: t('admin.user.emailPlaceholder'),
        rules: [{ rule: 'REQUIRED' }],
        disabled: !!user,
      },
      {
        name: 'status',
        type: 'select',
        label: t('admin.user.statusLabel'),
        rules: [{ rule: 'REQUIRED' }],
        options: [
          // { value: '', label: t('common.status.select') },
          { value: 'A', label: t('common.status.active') },
          { value: 'D', label: t('common.status.inactive') },
        ],
      },
    ],
    [user, t]
  );

  return (
    <Modal
      isOpen={isOpen}
      title={user ? t('admin.user.modalUpdateTitle') : t('admin.user.modalCreateTitle')}
      size="lg"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      closeOnOverlayClick={false}
      isSubmitDisabled={updateMutation.isPending}
      isSubmitLoading={updateMutation.isPending}
      multipleTabs={!!user}
      tabItems={[
        {
          id: 'sessions',
          show: !!user,
          name: t('admin.user.modalSessionTab', {
            count: activeSessionsCount,
            defaultValue: `Phiên đăng nhập (${activeSessionsCount})`,
          }),
          title: t('admin.user.sessions.title', 'Danh sách thiết bị & phiên đăng nhập'),
          description: t(
            'admin.user.sessions.description',
            'Giám sát các thiết bị đăng nhập của người dùng, hỗ trợ cưỡng chế đăng xuất phiên đang hoạt động hoặc khóa/mở khóa thiết bị.'
          ),
          component: (
            <UserSessionsTab
              user={user}
              devices={devices}
              isDevicesLoading={isDevicesLoading}
              isDevicesFetching={isDevicesFetching}
              onRefetchDevices={refetchDevices}
            />
          ),
          icon: <MonitorSmartphone size={14} />,
        },
      ]}
      {...formGuard}
    >
      <CommonForm<UserFormState> form={form} fields={fields} />
    </Modal>
  );
};

export default UserDetailsModal;
