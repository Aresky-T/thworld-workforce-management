import { Check, Edit2, Eye, Plus, Trash2, X } from 'lucide-react';
import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

type ActionButtonProps = {
  type: 'create' | 'edit' | 'delete' | 'view' | 'accept' | 'approve' | 'reject' | 'custom';
  text?: string;
  size?: 'small' | 'medium' | 'large';
  icon?: React.ReactNode;
  tooltip?: string;
  className?: string;
  disabled?: boolean;
  visible?: boolean;
  onClick?: () => void;
};

const ActionButton: React.FC<ActionButtonProps> = ({
  type,
  text,
  size = 'small',
  icon,
  disabled,
  visible = true,
  className,
  tooltip,
  onClick,
}) => {
  const { t } = useTranslation();

  const renderIcon = useCallback(() => {
    if (icon) return icon;
    const iconSize = size === 'small' ? 12 : size === 'medium' ? 16 : 24;
    switch (type) {
      case 'create':
        return <Plus size={iconSize} />;
      case 'edit':
        return <Edit2 size={iconSize} />;
      case 'delete':
        return <Trash2 size={iconSize} />;
      case 'view':
        return <Eye size={iconSize} />;
      case 'accept':
      case 'approve':
        return <Check size={iconSize} />;
      case 'reject':
        return <X size={iconSize} />;
      default:
        return null;
    }
  }, [type, size, icon]);

  const renderText = useCallback(() => {
    if (text) return text;
    if (type) return t(`common.action.${type}`);
    return '';
  }, [text, type, t]);

  const getClassName = useCallback(() => {
    switch (type) {
      case 'create':
        return 'btn-primary';
      case 'edit':
        return 'btn-outline';
      case 'delete':
      case 'reject':
        return 'btn-danger';
      case 'view':
        return 'btn-outline';
      case 'accept':
      case 'approve':
        return 'btn-success';
      default:
        return '';
    }
  }, [type]);

  const getButtonSize = useCallback(() => {
    switch (size) {
      case 'small':
        return 'btn-sm';
      case 'medium':
        return 'btn-md';
      case 'large':
        return 'btn-lg';
      default:
        return '';
    }
  }, [size]);

  if (!visible) return null;

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      disabled={disabled}
      className={`btn d-inline-flex align-items-center gap-1 text-nowrap ${getClassName()} ${getButtonSize()} ${className || ''}`}
      title={tooltip || renderText()}
    >
      {renderIcon()}
      {renderText()}
    </button>
  );
};

export default ActionButton;
