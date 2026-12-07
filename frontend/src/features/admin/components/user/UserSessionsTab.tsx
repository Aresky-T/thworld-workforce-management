import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import {
  Clock,
  Cpu,
  Fingerprint,
  Globe,
  Lock,
  LogOut,
  Monitor,
  MonitorSmartphone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Unlock,
} from 'lucide-react';
import apis from '@/apis';
import { showConfirm } from '@/components/common/ConfirmModal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDateTime } from '@/utils/dateHelper';
import { getDeviceId } from '@/utils/device';
import type { DeviceType, UserDeviceResponse, UserResponse } from '@/types/auth.types';

type SessionFilterType = 'all' | 'active' | 'blocked';

interface UserSessionsTabProps {
  user: UserResponse | null;
  devices: UserDeviceResponse[];
  isDevicesLoading: boolean;
  isDevicesFetching: boolean;
  onRefetchDevices: () => void;
}

const UserSessionsTab: React.FC<UserSessionsTabProps> = ({
  user,
  devices,
  isDevicesLoading: isLoading,
  isDevicesFetching: isFetching,
  onRefetchDevices: refetch,
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.userInfo);
  const currentClientDeviceId = useMemo(() => getDeviceId(), []);
  const [filter, setFilter] = useState<SessionFilterType>('all');

  const userId = user?.id || '';
  const isSelfUser = Boolean(userId && currentUser?.id && userId === currentUser.id);

  // Kiểm tra xem thiết bị này có phải là phiên/thiết bị hiện tại của chính admin đang thao tác hay không
  const isCurrentSessionDevice = (device: UserDeviceResponse): boolean => {
    return (
      Boolean(device.isCurrentDevice) ||
      (isSelfUser && Boolean(currentClientDeviceId && device.deviceId === currentClientDeviceId))
    );
  };

  const sortedDevices: UserDeviceResponse[] = useMemo(() => {
    const list = devices || [];
    // Sắp xếp ưu tiên thiết bị hiện tại -> phiên đang active -> thời gian hoạt động gần nhất
    return [...list].sort((a, b) => {
      const aCurrent = isCurrentSessionDevice(a);
      const bCurrent = isCurrentSessionDevice(b);
      if (aCurrent !== bCurrent) {
        return aCurrent ? -1 : 1;
      }
      if (a.hasActiveSession !== b.hasActiveSession) {
        return a.hasActiveSession ? -1 : 1;
      }
      return new Date(b.lastActiveAt || 0).getTime() - new Date(a.lastActiveAt || 0).getTime();
    });
    //eslint-disable-next-line
  }, [devices, isCurrentSessionDevice, isCurrentSessionDevice]);

  const activeDevicesCount = useMemo(
    () => sortedDevices.filter((d) => d.hasActiveSession).length,
    [sortedDevices]
  );

  const blockedDevicesCount = useMemo(
    () => sortedDevices.filter((d) => d.isBlocked).length,
    [sortedDevices]
  );

  const filteredDevices = useMemo(() => {
    if (filter === 'active') {
      return sortedDevices.filter((d) => d.hasActiveSession);
    }
    if (filter === 'blocked') {
      return sortedDevices.filter((d) => d.isBlocked);
    }
    return sortedDevices;
  }, [sortedDevices, filter]);

  // PATCH /api/v1/users/{userId}/devices/{deviceId}/block
  const blockMutation = useMutation({
    mutationFn: ({ deviceId, isBlocked }: { deviceId: string; isBlocked: boolean }) =>
      apis.auth.updateUserDeviceBlockStatus(userId, deviceId, isBlocked),
    onSuccess: (_res, variables) => {
      toast.success(
        variables.isBlocked
          ? t(
              'admin.user.sessions.toast.blockSuccess',
              'Đã khóa thiết bị và thu hồi phiên đăng nhập.'
            )
          : t('admin.user.sessions.toast.unblockSuccess', 'Đã mở khóa thiết bị thành công.')
      );
      void queryClient.invalidateQueries({ queryKey: ['adminUserDevices', userId] });
    },
    onError: (err: any) => {
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        err?.message ||
        t('admin.user.sessions.toast.blockError', 'Không thể cập nhật trạng thái khóa thiết bị.');
      toast.error(`${t('common.operationFailed')}: ${msg}`);
    },
  });

  // POST /api/v1/users/{userId}/devices/{deviceId}/revoke
  const revokeMutation = useMutation({
    mutationFn: (deviceId: string) => apis.auth.revokeUserDeviceByAdmin(userId, deviceId),
    onSuccess: () => {
      toast.success(
        t(
          'admin.user.sessions.toast.revokeSuccess',
          'Đã cưỡng chế đăng xuất thiết bị của người dùng.'
        )
      );
      void queryClient.invalidateQueries({ queryKey: ['adminUserDevices', userId] });
    },
    onError: (err: any) => {
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        err?.message ||
        t('admin.user.sessions.toast.revokeError', 'Không thể cưỡng chế đăng xuất thiết bị.');
      toast.error(`${t('common.operationFailed')}: ${msg}`);
    },
  });

  const renderDeviceIcon = (deviceType: DeviceType) => {
    switch (deviceType) {
      case 'MOBILE':
        return <Smartphone size={20} />;
      case 'TABLET':
        return <Tablet size={20} />;
      case 'DESKTOP':
        return <Monitor size={20} />;
      case 'UNKNOWN':
      default:
        return <MonitorSmartphone size={20} />;
    }
  };

  const getOsShortBadge = (os?: string | null): string => {
    if (!os) return 'OS';
    const lower = os.toLowerCase();
    if (lower.includes('windows')) return 'WIN';
    if (lower.includes('mac')) return 'MAC';
    if (lower.includes('ios') || lower.includes('iphone') || lower.includes('ipad')) return 'iOS';
    if (lower.includes('android')) return 'AND';
    if (lower.includes('linux') || lower.includes('ubuntu')) return 'LNX';
    return os.slice(0, 3).toUpperCase();
  };

  const handleToggleBlock = async (device: UserDeviceResponse) => {
    if (isCurrentSessionDevice(device)) return;
    const nextBlocked = !device.isBlocked;
    const confirmed = await showConfirm(
      nextBlocked
        ? t(
            'admin.user.sessions.confirm.blockMessage',
            'Bạn có chắc chắn muốn khóa thiết bị "{{name}}"? Phiên đăng nhập đang hoạt động trên thiết bị này (nếu có) sẽ bị thu hồi ngay lập tức.',
            { name: device.deviceName }
          )
        : t(
            'admin.user.sessions.confirm.unblockMessage',
            'Bạn có chắc chắn muốn mở khóa thiết bị "{{name}}" để cho phép người dùng đăng nhập lại?',
            { name: device.deviceName }
          ),
      {
        title: nextBlocked
          ? t('admin.user.sessions.confirm.blockTitle', 'Khóa thiết bị')
          : t('admin.user.sessions.confirm.unblockTitle', 'Mở khóa thiết bị'),
        confirmText: nextBlocked
          ? t('admin.user.sessions.confirm.blockBtn', 'Khóa thiết bị')
          : t('admin.user.sessions.confirm.unblockBtn', 'Mở khóa'),
        cancelText: t('common.action.cancel'),
        type: nextBlocked ? 'danger' : 'warning',
      }
    );

    if (confirmed) {
      blockMutation.mutate({ deviceId: device.id, isBlocked: nextBlocked });
    }
  };

  const handleForceLogout = async (device: UserDeviceResponse) => {
    if (isCurrentSessionDevice(device)) return;
    const confirmed = await showConfirm(
      t(
        'admin.user.sessions.confirm.revokeMessage',
        'Bạn có chắc chắn muốn cưỡng chế đăng xuất phiên làm việc trên thiết bị "{{name}}"?',
        { name: device.deviceName }
      ),
      {
        title: t('admin.user.sessions.confirm.revokeTitle', 'Cưỡng chế đăng xuất'),
        confirmText: t('admin.user.sessions.confirm.revokeBtn', 'Đăng xuất'),
        cancelText: t('common.action.cancel'),
        type: 'danger',
      }
    );

    if (confirmed) {
      revokeMutation.mutate(device.id);
    }
  };

  if (!userId) {
    return (
      <div className="text-center py-4 text-muted">
        {t(
          'admin.user.sessions.noUserSelected',
          'Vui lòng chọn hoặc lưu tài khoản trước khi xem phiên đăng nhập.'
        )}
      </div>
    );
  }

  if (isLoading) {
    return <LoadingSpinner fullPage={false} />;
  }

  return (
    <div className="admin-user-sessions">
      {/* Thanh công cụ lọc & làm mới */}
      <div className="admin-user-sessions-toolbar">
        <div className="sub-tabs" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`sub-tab-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            {t('admin.user.sessions.filterAll', 'Tất cả')} ({sortedDevices.length})
          </button>
          <button
            type="button"
            className={`sub-tab-btn ${filter === 'active' ? 'active' : ''}`}
            onClick={() => setFilter('active')}
          >
            {t('admin.user.sessions.filterActive', 'Đang hoạt động')} ({activeDevicesCount})
          </button>
          <button
            type="button"
            className={`sub-tab-btn ${filter === 'blocked' ? 'active' : ''}`}
            onClick={() => setFilter('blocked')}
          >
            {t('admin.user.sessions.filterBlocked', 'Đã khóa')} ({blockedDevicesCount})
          </button>
        </div>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => void refetch()}
          disabled={isFetching}
          title={t('auth.myDevices.refresh', 'Làm mới')}
        >
          <RefreshCw size={14} className={isFetching ? 'wfm-spinner' : ''} />
          <span>{t('auth.myDevices.refresh', 'Làm mới')}</span>
        </button>
      </div>

      {/* Danh sách thiết bị / phiên đăng nhập */}
      {filteredDevices.length === 0 ? (
        <div className="admin-user-sessions-empty">
          <MonitorSmartphone size={36} className="text-muted mb-2" style={{ opacity: 0.45 }} />
          <p className="mb-1 fw-semibold" style={{ color: 'var(--text-main)' }}>
            {filter === 'active'
              ? t(
                  'admin.user.sessions.emptyActiveTitle',
                  'Không có phiên đăng nhập nào đang hoạt động'
                )
              : filter === 'blocked'
                ? t('admin.user.sessions.emptyBlockedTitle', 'Không có thiết bị nào đang bị khóa')
                : t('admin.user.sessions.emptyAllTitle', 'Chưa ghi nhận thiết bị đăng nhập nào')}
          </p>
          <small className="text-muted">
            {t(
              'admin.user.sessions.emptyDesc',
              'Thông tin thiết bị và phiên làm việc sẽ xuất hiện khi người dùng đăng nhập vào hệ thống.'
            )}
          </small>
        </div>
      ) : (
        <div className="admin-user-sessions-list">
          {filteredDevices.map((device) => {
            const isCurrentDevice = isCurrentSessionDevice(device);
            const isActionPending =
              (blockMutation.isPending && blockMutation.variables?.deviceId === device.id) ||
              (revokeMutation.isPending && revokeMutation.variables === device.id);

            return (
              <div
                key={device.id}
                className={`admin-user-session-card ${
                  device.hasActiveSession ? 'is-active' : ''
                } ${device.isBlocked ? 'is-blocked' : ''}`}
              >
                {/* Header của thiết bị: Icon + Tên + Badges + Nút thao tác */}
                <div className="admin-user-session-header">
                  <div className="my-device-item-left">
                    <div
                      className={`my-device-icon-box ${
                        device.isBlocked
                          ? 'blocked-box'
                          : device.hasActiveSession
                            ? 'active-box'
                            : ''
                      }`}
                    >
                      {renderDeviceIcon(device.deviceType)}
                      <span className="my-device-os-mini-badge">{getOsShortBadge(device.os)}</span>
                    </div>

                    <div className="my-device-info">
                      <div className="my-device-title-row">
                        <span className="my-device-name">{device.deviceName}</span>

                        {isCurrentDevice && (
                          <span className="my-device-pill custom-name">
                            {t('auth.myDevices.thisDevice', 'Thiết bị này')}
                          </span>
                        )}

                        {device.hasActiveSession ? (
                          <span className="my-device-pill trusted">
                            <span className="admin-session-dot active" />
                            {t('auth.myDevices.activeSession', 'Đang hoạt động')}
                          </span>
                        ) : (
                          <span className="my-device-pill inactive-pill">
                            <span className="admin-session-dot" />
                            {t('auth.myDevices.loggedOutSession', 'Đã đăng xuất')}
                          </span>
                        )}

                        {device.isBlocked && (
                          <span className="my-device-pill blocked">
                            <ShieldAlert size={12} />
                            {t('auth.myDevices.blockedBadge', 'Đã bị khóa')}
                          </span>
                        )}

                        {device.isTrusted && (
                          <span className="my-device-pill custom-name">
                            <ShieldCheck size={12} />
                            {t('auth.myDevices.trustedBadge', 'Tin cậy')}
                          </span>
                        )}
                      </div>

                      <div className="my-device-meta-row">
                        <span>
                          {t(`auth.myDevices.deviceType.${device.deviceType || 'UNKNOWN'}`)}
                        </span>
                        {device.browser && (
                          <>
                            <span>•</span>
                            <span>{device.browser}</span>
                          </>
                        )}
                        {device.os && (
                          <>
                            <span>•</span>
                            <span>{device.os}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Các nút thao tác quản trị: Khóa/Mở khóa & Cưỡng chế đăng xuất (Ẩn với thiết bị hiện tại của chính admin) */}
                  <div className="admin-user-session-actions">
                    {isCurrentDevice ? (
                      <span
                        className="badge badge-secondary cursor-not-allowed"
                        title={t(
                          'admin.user.sessions.currentDeviceTooltip',
                          'Không thể khóa hoặc cưỡng chế đăng xuất thiết bị hiện tại bạn đang thao tác'
                        )}
                      >
                        {t('admin.user.sessions.currentDeviceProtected', 'Thiết bị đang thao tác')}
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={`btn btn-sm ${device.isBlocked ? 'btn-create' : 'btn-outline'}`}
                          disabled={isActionPending}
                          onClick={() => void handleToggleBlock(device)}
                          title={
                            device.isBlocked
                              ? t('admin.user.sessions.unblockTooltip', 'Mở khóa thiết bị này')
                              : t('admin.user.sessions.blockTooltip', 'Khóa thiết bị này')
                          }
                        >
                          {device.isBlocked ? (
                            <>
                              <Unlock size={13} />
                              <span>{t('admin.user.sessions.unblockBtn', 'Mở khóa')}</span>
                            </>
                          ) : (
                            <>
                              <Lock size={13} />
                              <span>{t('admin.user.sessions.blockBtn', 'Khóa thiết bị')}</span>
                            </>
                          )}
                        </button>

                        {device.hasActiveSession && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isActionPending}
                            onClick={() => void handleForceLogout(device)}
                            title={t(
                              'admin.user.sessions.revokeTooltip',
                              'Cưỡng chế đăng xuất phiên làm việc của thiết bị này'
                            )}
                          >
                            <LogOut size={13} />
                            <span>{t('admin.user.sessions.revokeBtn', 'Đăng xuất')}</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Chi tiết thông tin thiết bị & Thời gian đăng nhập */}
                <div className="admin-user-session-meta-grid">
                  <div className="admin-user-session-meta-item">
                    <span className="meta-label">
                      <Clock size={13} />
                      {t('auth.myDevices.modal.lastActiveLabel', 'Hoạt động gần nhất')}:
                    </span>
                    <span className="meta-value">{formatDateTime(device.lastActiveAt)}</span>
                  </div>

                  <div className="admin-user-session-meta-item">
                    <span className="meta-label">
                      <Clock size={13} />
                      {t('auth.myDevices.modal.firstLoginLabel', 'Đăng nhập lần đầu')}:
                    </span>
                    <span className="meta-value">{formatDateTime(device.firstLoginAt)}</span>
                  </div>

                  <div className="admin-user-session-meta-item">
                    <span className="meta-label">
                      <Globe size={13} />
                      {t('auth.myDevices.modal.lastIpLabel', 'Địa chỉ IP gần nhất')}:
                    </span>
                    <span className="meta-value">
                      <code>{device.lastIp || t('auth.myDevices.unknownIp', 'Không rõ IP')}</code>
                    </span>
                  </div>

                  <div className="admin-user-session-meta-item">
                    <span className="meta-label">
                      <Cpu size={13} />
                      {t('admin.user.sessions.platformLabel', 'Nền tảng / Trình duyệt')}:
                    </span>
                    <span className="meta-value">
                      {device.browser || t('auth.myDevices.unknownBrowser', 'Không rõ')} •{' '}
                      {device.os || t('auth.myDevices.unknownOs', 'Không rõ HĐH')}
                    </span>
                  </div>

                  <div className="admin-user-session-meta-item full-span">
                    <span className="meta-label">
                      <Fingerprint size={13} />
                      {t('auth.myDevices.modal.deviceIdLabel', 'Mã định danh (Device ID)')}:
                    </span>
                    <span className="meta-value mono">{device.deviceId}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UserSessionsTab;
