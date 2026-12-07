import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ChevronRight,
  Monitor,
  Smartphone,
  Tablet,
  MonitorSmartphone,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  LogOut,
  Trash2,
  Edit2,
  Globe,
  Clock,
  Cpu,
  Fingerprint,
  Check,
} from 'lucide-react';
import apis from '@/apis';
import { useAuthStore } from '@/store/useAuthStore';
import { useStaffStore } from '@/store/useStaffStore';
import Modal from '@/components/common/Modal';
import { showConfirm } from '@/components/common/ConfirmModal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatDateTime } from '@/utils/dateHelper';
import type { DeviceType, UserDeviceResponse } from '@/types/auth.types';

export const MyDevicesPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { userInfo } = useAuthStore();
  const { details: staff } = useStaffStore();

  // Multi-select logout mode (Facebook "Chọn thiết bị để đăng xuất")
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<string[]>([]);

  // Device details modal state
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [deviceNameInput, setDeviceNameInput] = useState('');

  // Resolve user display name for Facebook-style subheader ("<User> • TH World WFM")
  const userRoles = userInfo?.roles?.map((r) => r.toUpperCase()) || [];
  const isAdmin = userRoles.includes('ADMIN') || userRoles.includes('SUPER_ADMIN');
  const displayName = isAdmin
    ? 'Admin'
    : staff?.fullName || userInfo?.fullName || userInfo?.username || 'User';

  // ── 1. Query: GET /api/v1/devices/me ──
  const {
    data: devicesRes,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['myDevices'],
    queryFn: () => apis.auth.getMyDevices(),
  });

  const devices: UserDeviceResponse[] = useMemo(() => devicesRes?.data?.data || [], [devicesRes]);

  const currentDevice = useMemo(() => devices.find((d) => d.isCurrentDevice) || null, [devices]);

  const otherDevices = useMemo(() => devices.filter((d) => !d.isCurrentDevice), [devices]);

  const activeOtherDevices = useMemo(
    () => otherDevices.filter((d) => d.hasActiveSession),
    [otherDevices]
  );

  const activeDevice = useMemo(
    () => devices.find((d) => d.id === activeDeviceId) || null,
    [devices, activeDeviceId]
  );

  // ── 2. Mutations matching UserDeviceController ──

  // PATCH /api/v1/devices/me/{deviceId}/name
  const renameMutation = useMutation({
    mutationFn: ({ deviceId, deviceName }: { deviceId: string; deviceName: string }) =>
      apis.auth.renameMyDevice(deviceId, deviceName),
    onSuccess: (res) => {
      toast.success(t('auth.myDevices.toast.renameSuccess'));
      const updated = res?.data?.data;
      if (updated?.deviceName) {
        setDeviceNameInput(updated.deviceName);
      }
      void queryClient.invalidateQueries({ queryKey: ['myDevices'] });
    },
    onError: (err: any) => {
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        t('auth.myDevices.toast.renameError');
      toast.error(msg);
    },
  });

  // PATCH /api/v1/devices/me/{deviceId}/trust
  const trustMutation = useMutation({
    mutationFn: ({ deviceId, isTrusted }: { deviceId: string; isTrusted: boolean }) =>
      apis.auth.updateMyDeviceTrust(deviceId, isTrusted),
    onSuccess: (_res, variables) => {
      toast.success(
        variables.isTrusted
          ? t('auth.myDevices.toast.trustEnabled')
          : t('auth.myDevices.toast.trustDisabled')
      );
      void queryClient.invalidateQueries({ queryKey: ['myDevices'] });
    },
    onError: (err: any) => {
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        t('auth.myDevices.toast.trustError');
      toast.error(msg);
    },
  });

  // POST /api/v1/devices/me/{deviceId}/revoke
  const revokeOneMutation = useMutation({
    mutationFn: (deviceId: string) => apis.auth.revokeMyDevice(deviceId),
    onSuccess: () => {
      toast.success(t('auth.myDevices.toast.revokeSuccess'));
      void queryClient.invalidateQueries({ queryKey: ['myDevices'] });
    },
    onError: (err: any) => {
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        t('auth.myDevices.toast.revokeError');
      toast.error(msg);
    },
  });

  // Bulk revoke selected devices via POST /api/v1/devices/me/{deviceId}/revoke
  const revokeSelectedMutation = useMutation({
    mutationFn: async (deviceIds: string[]) => {
      await Promise.all(deviceIds.map((id) => apis.auth.revokeMyDevice(id)));
      return deviceIds.length;
    },
    onSuccess: (count) => {
      toast.success(t('auth.myDevices.toast.revokeSelectedSuccess', { count }));
      setSelectedDeviceIds([]);
      setIsSelectMode(false);
      void queryClient.invalidateQueries({ queryKey: ['myDevices'] });
    },
    onError: (err: any) => {
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        t('auth.myDevices.toast.revokeError');
      toast.error(msg);
    },
  });

  // POST /api/v1/devices/me/revoke-others
  const revokeOthersMutation = useMutation({
    mutationFn: () => apis.auth.revokeOtherDevices(),
    onSuccess: (res) => {
      const revokedCount = res?.data?.data ?? activeOtherDevices.length;
      toast.success(t('auth.myDevices.toast.revokeOthersSuccess', { count: revokedCount }));
      setSelectedDeviceIds([]);
      setIsSelectMode(false);
      void queryClient.invalidateQueries({ queryKey: ['myDevices'] });
    },
    onError: (err: any) => {
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        t('auth.myDevices.toast.revokeError');
      toast.error(msg);
    },
  });

  // DELETE /api/v1/devices/me/{deviceId}
  const deleteDeviceMutation = useMutation({
    mutationFn: (deviceId: string) => apis.auth.deleteMyDevice(deviceId),
    onSuccess: () => {
      toast.success(t('auth.myDevices.toast.deleteSuccess'));
      setActiveDeviceId(null);
      void queryClient.invalidateQueries({ queryKey: ['myDevices'] });
    },
    onError: (err: any) => {
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        t('auth.myDevices.toast.deleteError');
      toast.error(msg);
    },
  });

  // ── 3. UI Helpers ──

  const renderDeviceIcon = (deviceType: DeviceType) => {
    switch (deviceType) {
      case 'MOBILE':
        return <Smartphone size={22} />;
      case 'TABLET':
        return <Tablet size={22} />;
      case 'DESKTOP':
        return <Monitor size={22} />;
      case 'UNKNOWN':
      default:
        return <MonitorSmartphone size={22} />;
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

  /**
   * Formats lastActiveAt in Facebook Login Activity style:
   * - Today: "Hôm nay lúc 18:24"
   * - Yesterday: "Hôm qua lúc 18:24"
   * - Same year: "29 tháng 6 lúc 19:26"
   * - Older year: "15/01/2025 lúc 19:32"
   */
  const formatFacebookActivityTime = (dateStr?: string | null): string => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;

    const now = new Date();
    const locale = i18n.language?.startsWith('vi') ? 'vi-VN' : 'en-US';
    const timePart = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);

    const isSameDay =
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();

    if (isSameDay) {
      return t('auth.myDevices.timeTodayAt', { time: timePart });
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      date.getFullYear() === yesterday.getFullYear() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getDate() === yesterday.getDate();

    if (isYesterday) {
      return t('auth.myDevices.timeYesterdayAt', { time: timePart });
    }

    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    if (year === now.getFullYear()) {
      return t('auth.myDevices.timeDayMonthAt', {
        day,
        month,
        time: timePart,
      });
    }

    return t('auth.myDevices.timeFullDateAt', {
      day: String(day).padStart(2, '0'),
      month: String(month).padStart(2, '0'),
      year,
      time: timePart,
    });
  };

  // ── 4. Event Handlers ──

  const handleOpenDeviceModal = (device: UserDeviceResponse) => {
    if (isSelectMode && !device.isCurrentDevice) {
      if (!device.hasActiveSession) return;
      handleToggleSelectDevice(device.id);
      return;
    }
    setActiveDeviceId(device.id);
    setDeviceNameInput(device.deviceName || '');
  };

  const handleCloseDeviceModal = () => {
    setActiveDeviceId(null);
    setDeviceNameInput('');
  };

  const handleToggleSelectDevice = (deviceId: string) => {
    setSelectedDeviceIds((prev) =>
      prev.includes(deviceId) ? prev.filter((id) => id !== deviceId) : [...prev, deviceId]
    );
  };

  const handleSelectAllActive = () => {
    const allActiveIds = activeOtherDevices.map((d) => d.id);
    if (selectedDeviceIds.length === allActiveIds.length) {
      setSelectedDeviceIds([]);
    } else {
      setSelectedDeviceIds(allActiveIds);
    }
  };

  const handleSaveDeviceName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDevice) return;
    const trimmed = deviceNameInput.trim();
    if (!trimmed || trimmed.length > 150) {
      toast.error(t('auth.myDevices.modal.renameValidation'));
      return;
    }
    if (trimmed === activeDevice.deviceName) return;
    renameMutation.mutate({ deviceId: activeDevice.id, deviceName: trimmed });
  };

  const handleToggleTrust = (device: UserDeviceResponse) => {
    trustMutation.mutate({
      deviceId: device.id,
      isTrusted: !device.isTrusted,
    });
  };

  const handleRevokeSingleDevice = async (device: UserDeviceResponse) => {
    const confirmed = await showConfirm(
      t('auth.myDevices.confirm.revokeOneMessage', { name: device.deviceName }),
      {
        title: t('auth.myDevices.confirm.revokeOneTitle'),
        confirmText: t('auth.myDevices.confirm.revokeOneBtn'),
        cancelText: t('common.action.cancel'),
        type: 'danger',
      }
    );
    if (confirmed) {
      revokeOneMutation.mutate(device.id);
    }
  };

  const handleRevokeSelectedDevices = async () => {
    if (selectedDeviceIds.length === 0) return;
    const confirmed = await showConfirm(
      t('auth.myDevices.confirm.revokeSelectedMessage', { count: selectedDeviceIds.length }),
      {
        title: t('auth.myDevices.confirm.revokeSelectedTitle'),
        confirmText: t('auth.myDevices.confirm.revokeSelectedBtn', {
          count: selectedDeviceIds.length,
        }),
        cancelText: t('common.action.cancel'),
        type: 'danger',
      }
    );
    if (confirmed) {
      revokeSelectedMutation.mutate(selectedDeviceIds);
    }
  };

  const handleRevokeAllOtherDevices = async () => {
    const confirmed = await showConfirm(t('auth.myDevices.confirm.revokeOthersMessage'), {
      title: t('auth.myDevices.confirm.revokeOthersTitle'),
      confirmText: t('auth.myDevices.confirm.revokeOthersBtn'),
      cancelText: t('common.action.cancel'),
      type: 'danger',
    });
    if (confirmed) {
      revokeOthersMutation.mutate();
    }
  };

  const handleDeleteDevice = async (device: UserDeviceResponse) => {
    const confirmed = await showConfirm(
      t('auth.myDevices.confirm.deleteMessage', { name: device.deviceName }),
      {
        title: t('auth.myDevices.confirm.deleteTitle'),
        confirmText: t('auth.myDevices.confirm.deleteBtn'),
        cancelText: t('common.action.cancel'),
        type: 'danger',
      }
    );
    if (confirmed) {
      deleteDeviceMutation.mutate(device.id);
    }
  };

  if (isLoading) {
    return <LoadingSpinner fullPage={false} />;
  }

  return (
    <div className="my-devices-container">
      {/* ── Top Navigation Bar ── */}
      <div className="my-devices-top-nav">
        <button type="button" className="my-devices-back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
          <span>{t('auth.myDevices.back')}</span>
        </button>

        <button
          type="button"
          className="my-devices-back-btn"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw size={15} className={isFetching ? 'wfm-spinner' : ''} />
          <span>{t('auth.myDevices.refresh')}</span>
        </button>
      </div>

      {/* ── Page Header (Facebook Login Activity Header Style) ── */}
      <div className="my-devices-header-block">
        <div className="my-devices-user-sub">
          {t('auth.myDevices.platformTitle', { name: displayName })}
        </div>
        <h2 className="my-devices-title">{t('auth.myDevices.title')}</h2>
        <p className="my-devices-subtitle">{t('auth.myDevices.subtitle')}</p>
      </div>

      {/* ── Section 1: Current Device ("Thiết bị này") ── */}
      {currentDevice && (
        <div className="my-devices-section">
          <div className="glass-panel my-devices-card current-device-card">
            <button
              type="button"
              className="my-device-item current"
              onClick={() => handleOpenDeviceModal(currentDevice)}
            >
              <div className="my-device-item-left">
                <div className="my-device-icon-box">
                  {renderDeviceIcon(currentDevice.deviceType)}
                  <span className="my-device-os-mini-badge">
                    {getOsShortBadge(currentDevice.os)}
                  </span>
                </div>

                <div className="my-device-info">
                  <div className="my-device-title-row">
                    <span className="my-device-name">{currentDevice.deviceName}</span>
                    {currentDevice.isTrusted && (
                      <span className="my-device-pill trusted">
                        <ShieldCheck size={12} />
                        {t('auth.myDevices.trustedBadge')}
                      </span>
                    )}
                    {currentDevice.isCustomName && (
                      <span className="my-device-pill custom-name">
                        {t('auth.myDevices.customNameBadge')}
                      </span>
                    )}
                  </div>

                  <div className="my-device-meta-row">
                    <span>
                      {currentDevice.lastIp
                        ? t('auth.myDevices.ipLabel', { ip: currentDevice.lastIp })
                        : t('auth.myDevices.unknownIp')}
                    </span>
                    {currentDevice.browser && (
                      <>
                        <span>•</span>
                        <span>{currentDevice.browser}</span>
                      </>
                    )}
                    <span>•</span>
                    <span className="my-device-this-tag">{t('auth.myDevices.thisDevice')}</span>
                  </div>
                </div>
              </div>

              <div className="my-device-item-right">
                <ChevronRight size={18} />
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ── Section 2: Logins on Other Devices ("Lần đăng nhập trên thiết bị khác") ── */}
      <div className="my-devices-section">
        <div className="my-devices-section-header">
          <h3 className="my-devices-section-title">
            {t('auth.myDevices.otherDevicesSection')} ({otherDevices.length})
          </h3>

          {isSelectMode && activeOtherDevices.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleSelectAllActive}
            >
              <Check size={14} className="mr-1" />
              {t('auth.myDevices.selectAllActive', { count: activeOtherDevices.length })}
            </button>
          )}
        </div>

        <div className="glass-panel my-devices-card">
          {otherDevices.length > 0 ? (
            <>
              {otherDevices.map((device) => {
                const isSelected = selectedDeviceIds.includes(device.id);
                const canSelect = device.hasActiveSession;

                return (
                  <button
                    key={device.id}
                    type="button"
                    className={`my-device-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleOpenDeviceModal(device)}
                  >
                    <div className="my-device-item-left">
                      {isSelectMode && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            alignSelf: 'center',
                          }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            className="tree-checkbox"
                            disabled={!canSelect}
                            checked={isSelected}
                            onChange={() => handleToggleSelectDevice(device.id)}
                          />
                        </div>
                      )}

                      <div className="my-device-icon-box">
                        {renderDeviceIcon(device.deviceType)}
                        <span className="my-device-os-mini-badge">
                          {getOsShortBadge(device.os)}
                        </span>
                      </div>

                      <div className="my-device-info">
                        <div className="my-device-title-row">
                          <span className="my-device-name">{device.deviceName}</span>
                          {device.isTrusted && (
                            <span className="my-device-pill trusted">
                              <ShieldCheck size={12} />
                              {t('auth.myDevices.trustedBadge')}
                            </span>
                          )}
                          {device.isBlocked && (
                            <span className="my-device-pill blocked">
                              <ShieldAlert size={12} />
                              {t('auth.myDevices.blockedBadge')}
                            </span>
                          )}
                        </div>

                        <div className="my-device-meta-row">
                          <span>
                            {device.lastIp
                              ? t('auth.myDevices.ipLabel', { ip: device.lastIp })
                              : t('auth.myDevices.unknownIp')}
                          </span>
                          <span>•</span>
                          <span>{formatFacebookActivityTime(device.lastActiveAt)}</span>
                          <span>•</span>
                          <span
                            className={
                              device.hasActiveSession
                                ? 'my-device-active-tag'
                                : 'my-device-inactive-tag'
                            }
                          >
                            {device.hasActiveSession
                              ? t('auth.myDevices.activeSession')
                              : t('auth.myDevices.loggedOutSession')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="my-device-item-right">
                      <ChevronRight size={18} />
                    </div>
                  </button>
                );
              })}

              {/* ── Card Bottom Action Bar ("Chọn thiết bị để đăng xuất") ── */}
              <div className="my-devices-card-footer">
                {!isSelectMode ? (
                  <>
                    <button
                      type="button"
                      className="my-devices-select-logout-trigger"
                      disabled={activeOtherDevices.length === 0}
                      onClick={() => {
                        setIsSelectMode(true);
                        setSelectedDeviceIds([]);
                      }}
                    >
                      <LogOut size={16} />
                      <span>{t('auth.myDevices.selectToLogout')}</span>
                    </button>

                    {activeOtherDevices.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={revokeOthersMutation.isPending}
                        onClick={() => void handleRevokeAllOtherDevices()}
                      >
                        <LogOut size={14} className="mr-1" />
                        {t('auth.myDevices.logoutAllOthers')} ({activeOtherDevices.length})
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setIsSelectMode(false);
                        setSelectedDeviceIds([]);
                      }}
                    >
                      {t('auth.myDevices.cancelSelection')}
                    </button>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={
                          selectedDeviceIds.length === 0 || revokeSelectedMutation.isPending
                        }
                        onClick={() => void handleRevokeSelectedDevices()}
                      >
                        <LogOut size={14} className="mr-1" />
                        {t('auth.myDevices.logoutSelected', {
                          count: selectedDeviceIds.length,
                        })}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="text-center p-4">
              <MonitorSmartphone size={40} className="text-muted mb-2" style={{ opacity: 0.5 }} />
              <p className="mb-1 fw-semibold" style={{ color: 'var(--text-main)' }}>
                {t('auth.myDevices.noOtherDevicesTitle')}
              </p>
              <small className="text-muted">{t('auth.myDevices.noOtherDevicesDesc')}</small>
            </div>
          )}
        </div>
      </div>

      {/* ── Device Details & Actions Modal ── */}
      <Modal
        isOpen={!!activeDevice}
        onClose={handleCloseDeviceModal}
        closeOnOverlayClick={false}
        title={t('auth.myDevices.modal.title')}
        size="md"
        customFooter={
          activeDevice ? (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                width: '100%',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {!activeDevice.isCurrentDevice && activeDevice.hasActiveSession && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={revokeOneMutation.isPending}
                    onClick={() => void handleRevokeSingleDevice(activeDevice)}
                  >
                    <LogOut size={14} className="mr-1" />
                    {t('auth.myDevices.modal.revokeBtn')}
                  </button>
                )}

                {!activeDevice.isCurrentDevice && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--danger)' }}
                    disabled={deleteDeviceMutation.isPending}
                    onClick={() => void handleDeleteDevice(activeDevice)}
                  >
                    <Trash2 size={14} className="mr-1" />
                    {t('auth.myDevices.modal.deleteBtn')}
                  </button>
                )}
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCloseDeviceModal}
              >
                {t('auth.myDevices.modal.closeBtn')}
              </button>
            </div>
          ) : undefined
        }
      >
        {activeDevice && (
          <div>
            {/* 1. Rename Device Form (PATCH /api/v1/devices/me/{deviceId}/name) */}
            <form onSubmit={handleSaveDeviceName} className="mb-3">
              <div className="form-item mb-2">
                <label htmlFor="deviceNameInput">
                  <Edit2 size={14} className="mr-1" />
                  {t('auth.myDevices.modal.deviceNameLabel')}
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    id="deviceNameInput"
                    type="text"
                    className="form-control"
                    maxLength={150}
                    value={deviceNameInput}
                    onChange={(e) => setDeviceNameInput(e.target.value)}
                    placeholder={t('auth.myDevices.modal.deviceNamePlaceholder')}
                    disabled={renameMutation.isPending}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                    disabled={
                      renameMutation.isPending ||
                      !deviceNameInput.trim() ||
                      deviceNameInput.trim() === activeDevice.deviceName
                    }
                  >
                    {renameMutation.isPending
                      ? t('auth.myDevices.modal.renaming')
                      : t('auth.myDevices.modal.renameBtn')}
                  </button>
                </div>
              </div>
            </form>

            {/* 2. Trusted Device Toggle (PATCH /api/v1/devices/me/{deviceId}/trust) */}
            <div className="my-device-trust-box">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    color: 'var(--text-main)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <ShieldCheck
                    size={16}
                    style={{
                      color: activeDevice.isTrusted ? 'var(--success)' : 'var(--text-muted)',
                    }}
                  />
                  {t('auth.myDevices.modal.trustSectionTitle')}
                </span>
                <small className="text-muted">{t('auth.myDevices.modal.trustSectionDesc')}</small>
              </div>

              <input
                type="checkbox"
                className="tree-checkbox"
                checked={!!activeDevice.isTrusted}
                disabled={trustMutation.isPending}
                onChange={() => handleToggleTrust(activeDevice)}
              />
            </div>

            {/* 3. Device Metadata Grid matching UserDeviceResponse fields */}
            <div className="my-device-detail-grid">
              <div className="my-device-detail-row">
                <span className="my-device-detail-label">
                  <MonitorSmartphone size={14} />
                  {t('auth.myDevices.modal.deviceTypeLabel')}
                </span>
                <span className="my-device-detail-value">
                  {t(`auth.myDevices.deviceType.${activeDevice.deviceType || 'UNKNOWN'}`)}
                </span>
              </div>

              <div className="my-device-detail-row">
                <span className="my-device-detail-label">
                  <Cpu size={14} />
                  {t('auth.myDevices.modal.osLabel')}
                </span>
                <span className="my-device-detail-value">
                  {activeDevice.os || t('auth.myDevices.unknownOs')}
                </span>
              </div>

              <div className="my-device-detail-row">
                <span className="my-device-detail-label">
                  <Globe size={14} />
                  {t('auth.myDevices.modal.browserLabel')}
                </span>
                <span className="my-device-detail-value">
                  {activeDevice.browser || t('auth.myDevices.unknownBrowser')}
                </span>
              </div>

              <div className="my-device-detail-row">
                <span className="my-device-detail-label">
                  <Globe size={14} />
                  {t('auth.myDevices.modal.lastIpLabel')}
                </span>
                <span className="my-device-detail-value">
                  {activeDevice.lastIp || t('auth.myDevices.unknownIp')}
                </span>
              </div>

              <div className="my-device-detail-row">
                <span className="my-device-detail-label">
                  <Fingerprint size={14} />
                  {t('auth.myDevices.modal.deviceIdLabel')}
                </span>
                <span
                  className="my-device-detail-value"
                  style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
                >
                  {activeDevice.deviceId}
                </span>
              </div>

              <div className="my-device-detail-row">
                <span className="my-device-detail-label">
                  <Clock size={14} />
                  {t('auth.myDevices.modal.firstLoginLabel')}
                </span>
                <span className="my-device-detail-value">
                  {formatDateTime(activeDevice.firstLoginAt)}
                </span>
              </div>

              <div className="my-device-detail-row">
                <span className="my-device-detail-label">
                  <Clock size={14} />
                  {t('auth.myDevices.modal.lastActiveLabel')}
                </span>
                <span className="my-device-detail-value">
                  {formatDateTime(activeDevice.lastActiveAt)}
                </span>
              </div>

              <div className="my-device-detail-row">
                <span className="my-device-detail-label">
                  <ShieldCheck size={14} />
                  {t('auth.myDevices.modal.sessionStatusLabel')}
                </span>
                <span className="my-device-detail-value">
                  {activeDevice.isCurrentDevice ? (
                    <span className="my-device-this-tag">
                      {t('auth.myDevices.thisDevice')} ({t('auth.myDevices.activeSession')})
                    </span>
                  ) : activeDevice.hasActiveSession ? (
                    <span className="my-device-active-tag">
                      {t('auth.myDevices.activeSession')}
                    </span>
                  ) : (
                    <span className="my-device-inactive-tag">
                      {t('auth.myDevices.loggedOutSession')}
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MyDevicesPage;
