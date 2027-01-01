import React, { useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, SaveIcon, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ModalTab from './ModalTab';
import type { ArrayItemValue, Nullable } from '@/types/generic.type';
import { useNavigationGuard } from '@/store/useNavigationGuardStore';
import showConfirm from './ConfirmModal';

interface ModalTabItemConfig {
  id: string;
  name: string;
  show?: boolean;
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  component: React.ReactNode;
}

export type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  // children?: React.ReactNode;
  readOnly?: boolean;

  // Footer & Buttons
  hideFooter?: boolean;
  submitText?: string;
  closeText?: string;
  resetText?: string;
  onSubmit?: (e?: React.FormEvent) => void | Promise<void>;
  onReset?: () => void;
  isSubmitDisabled?: boolean;
  isSubmitLoading?: boolean;
  submitButtonVariant?: 'primary' | 'danger' | 'warning' | 'success';

  // Tabs
  multipleTabs?: boolean;
  tabItems?: ModalTabItemConfig[];
  defaultActiveTab?: string;
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  generalTabName?: string;

  // Size options
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';

  // Advanced options
  customFooter?: React.ReactNode;
  closeOnOverlayClick?: boolean;
  className?: string;
  bodyClassName?: string;
  overlayStyle?: React.CSSProperties;

  // Guard
  /** ID của guard đã đăng ký trong useNavigationGuardStore */
  guardId?: string;
  /** Cho phép bật/tắt tính năng xác nhận rời khỏi modal */
  showConfirmDiscardChanges?: boolean;
  /** Tùy chọn thông điệp cảnh báo */
  confirmDiscardMessage?: string;
  /** Hàm callback khi người dùng xác nhận hủy thay đổi */
  onDiscardChanges?: () => void;
};

type ActiveTabState = Nullable<ArrayItemValue<ModalTabItemConfig[], 'id'>>;

const Modal: React.FC<PropsWithChildren<ModalProps>> = ({
  isOpen,
  onClose,
  title,
  children,
  readOnly = false,
  hideFooter = false,
  submitText,
  closeText,
  resetText,
  onSubmit,
  onReset,
  isSubmitDisabled = false,
  isSubmitLoading = false,
  submitButtonVariant = 'primary',
  multipleTabs = false,
  tabItems = [],
  defaultActiveTab = 'general',
  activeTab: activeTabProp,
  onTabChange,
  generalTabName,
  size = 'md',
  customFooter,
  closeOnOverlayClick = true,
  className = '',
  bodyClassName = '',
  overlayStyle,
  guardId,
  showConfirmDiscardChanges = false,
  confirmDiscardMessage,
  onDiscardChanges,
}) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [animateShow, setAnimateShow] = useState(false);
  // Modals state
  const [internalActiveTab, setInternalActiveTab] = useState<ActiveTabState>(defaultActiveTab);
  const activeTab = useMemo(
    () => (activeTabProp !== undefined ? activeTabProp : internalActiveTab),
    [activeTabProp, internalActiveTab]
  );
  const isGuardDirty = useNavigationGuard((s) => s.isGuardDirty);
  const getGuard = useNavigationGuard((s) => s.getGuard);
  const registerGuard = useNavigationGuard((s) => s.registerGuard);
  const unregisterGuard = useNavigationGuard((s) => s.unregisterGuard);

  const handleTabChange = (tabId: string) => {
    setInternalActiveTab(tabId);
    onTabChange?.(tabId);
  };

  const { t } = useTranslation();

  const handleClose = async () => {
    // 1. Kiểm tra tồn tại guard check và có đang bị dirty hay không
    if (showConfirmDiscardChanges && guardId && isGuardDirty(guardId)) {
      const guard = getGuard(guardId);
      const message =
        confirmDiscardMessage ||
        guard?.message ||
        t(
          'common.confirmDiscardChanges',
          'Bạn có thay đổi chưa lưu. Bạn có chắc muốn đóng và hủy các thay đổi này không?'
        );
      const confirmed = await showConfirm(message, {
        title: t('common.confirmDiscardTitle', 'Xác nhận hủy thay đổi'),
        confirmText: t('navigationGuard.leave', 'Bỏ thay đổi'),
        cancelText: t('navigationGuard.stay', 'Tiếp tục chỉnh sửa'),
        type: 'warning',
      });
      // Nếu người dùng chọn ở lại thì không đóng
      if (!confirmed) return;
      guard?.onLeave?.(); // Thực thi onLeave nếu có
    }

    // 2. Đóng bình thường nếu không dirty hoặc người dùng đã xác nhận
    handleTabChange(defaultActiveTab);
    onClose();
  };

  const sizeMaxWidths: Record<string, string> = {
    sm: '400px',
    md: '600px',
    lg: '800px',
    xl: '1100px',
    full: '95vw',
  };

  const submitBtnClass =
    submitButtonVariant === 'danger'
      ? 'btn-danger'
      : submitButtonVariant === 'warning'
        ? 'btn-warning'
        : submitButtonVariant === 'success'
          ? 'btn-success'
          : 'btn-primary';

  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!containerRef.current || !isOpen || !readOnly) return;

    function applyReadOnly() {
      // Set readOnly for all input, textarea
      const inputs = containerRef.current!.querySelectorAll('input, textarea, select');
      inputs.forEach((input) => {
        if (input.closest('[data-ignore-readonly="true"]')) return;

        const castReadOnly = input as HTMLInputElement | HTMLTextAreaElement;
        if (!castReadOnly.readOnly) {
          castReadOnly.readOnly = readOnly;
        }

        const castDisabled = input as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
        if (!castDisabled.disabled) {
          castDisabled.disabled = readOnly;
        }

        input.classList.toggle('readonly-input', readOnly);
      });
    }

    applyReadOnly();

    // Bắt các input được thêm/xóa động sau khi mount (children thay đổi)
    const observer = new MutationObserver(applyReadOnly);
    observer.observe(containerRef.current, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [readOnly, isOpen, shouldRender]);

  useEffect(() => {
    (function () {
      if (isOpen) {
        setShouldRender(true);
        const timer = setTimeout(() => setAnimateShow(true), 10);
        return () => clearTimeout(timer);
      } else {
        setAnimateShow(false);
        const timer = setTimeout(() => setShouldRender(false), 200);
        return () => clearTimeout(timer);
      }
    })();
  }, [isOpen]);

  useEffect(() => {
    (function () {
      if (!animateShow) setInternalActiveTab(defaultActiveTab);
    })();
    return () => {
      setInternalActiveTab(defaultActiveTab);
    };
  }, [defaultActiveTab, animateShow]);

  const onDiscardChangesRef = useRef(onDiscardChanges);
  useEffect(() => {
    onDiscardChangesRef.current = onDiscardChanges;
  }, [onDiscardChanges]);

  useEffect(() => {
    if (!guardId || !isOpen) {
      if (guardId) unregisterGuard?.(guardId);
      return;
    }

    registerGuard?.({
      id: guardId,
      isDirty: showConfirmDiscardChanges,
      message: confirmDiscardMessage,
      onLeave: () => onDiscardChangesRef.current?.(),
    });

    return () => {
      if (guardId) unregisterGuard?.(guardId);
    };
  }, [
    isOpen,
    showConfirmDiscardChanges,
    guardId,
    confirmDiscardMessage,
    registerGuard,
    unregisterGuard,
  ]);

  return (
    <>
      {shouldRender &&
        createPortal(
          <div
            className={`modal-overlay${animateShow ? ' show' : ''}`}
            style={{ ...overlayStyle }}
            onClick={closeOnOverlayClick ? handleClose : undefined}
          >
            <div
              className={`modal-container ${className}`}
              style={{ maxWidth: sizeMaxWidths[size] }}
              ref={containerRef}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                {title ? typeof title === 'string' ? <h2>{title}</h2> : title : <div />}
                <button
                  className="close-modal"
                  onClick={handleClose}
                  type="button"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              {multipleTabs && (
                <div className="modal-tabs">
                  <div
                    className={`modal-tab${activeTab === 'general' ? ' active' : ''}`}
                    onClick={() => handleTabChange('general')}
                  >
                    {generalTabName || t('admin.group.tabGeneral')}
                  </div>
                  {tabItems
                    .filter((tab) => tab.show)
                    .map((tab) => (
                      <div
                        key={tab.id}
                        className={`modal-tab${activeTab === tab.id ? ' active' : ''} d-flex align-items-center gap-1`}
                        onClick={() => handleTabChange(tab.id)}
                      >
                        {tab.icon}
                        {tab.name}
                      </div>
                    ))}
                </div>
              )}

              <div className={`modal-body ${bodyClassName}`}>
                {multipleTabs ? (
                  <>
                    {activeTab === 'general' ? (
                      <>{children}</>
                    ) : (
                      tabItems
                        .filter((tab) => tab.id === activeTab && tab.show)
                        .map((tab) => (
                          <ModalTab key={tab.id} title={tab.title} description={tab.description}>
                            {tab.component}
                          </ModalTab>
                        ))
                    )}
                  </>
                ) : (
                  <>{children}</>
                )}
              </div>

              {!hideFooter && (
                <div
                  className="modal-footer"
                  style={{
                    display: 'flex',
                    gap: '0.75rem',
                    justifyContent: 'flex-end',
                    width: '100%',
                  }}
                >
                  {customFooter ? (
                    customFooter
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleClose}
                        style={{ minWidth: '100px' }}
                      >
                        <X size={18} />
                        {closeText || t('common.action.close')}
                      </button>
                      {!readOnly && onReset && (
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={onReset}
                          style={{ minWidth: '100px' }}
                        >
                          <RotateCcw size={18} />
                          {resetText || t('common.action.reset')}
                        </button>
                      )}
                      {!readOnly && onSubmit && (
                        <button
                          type="button"
                          className={`btn ${submitBtnClass}`}
                          onClick={onSubmit}
                          disabled={isSubmitDisabled || isSubmitLoading}
                          style={{
                            minWidth: '100px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem',
                          }}
                        >
                          {isSubmitLoading && (
                            <span
                              className="spinner-border spinner-border-sm"
                              role="status"
                              aria-hidden="true"
                              style={{
                                width: '1rem',
                                height: '1rem',
                                border: '0.15em solid currentColor',
                                borderRightColor: 'transparent',
                                borderRadius: '50%',
                                animation: 'wfm-spin 0.75s linear infinite',
                              }}
                            />
                          )}
                          <SaveIcon size={18} />
                          {submitText || t('common.action.save')}
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default Modal;
