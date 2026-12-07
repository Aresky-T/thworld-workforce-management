import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface CommonSelectProps {
  id?: string;
  name?: string;
  value: string | number | undefined | null;
  options?: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  clearable?: boolean;
  /** Bật/tắt thanh tìm kiếm trong dropdown (mặc định tự bật khi có > 6 lựa chọn) */
  searchable?: boolean;
  isInvalid?: boolean;
  ariaDescribedBy?: string;
  className?: string;
  onChange: (value: string | number) => void;
  onBlur?: () => void;
}

/** Bỏ dấu tiếng Việt phục vụ tìm kiếm nhanh không dấu */
function normalizeSearchText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export const CommonSelect: React.FC<CommonSelectProps> = ({
  id,
  name,
  value,
  options = [],
  placeholder,
  disabled = false,
  readOnly = false,
  required = false,
  clearable = false,
  searchable,
  isInvalid = false,
  ariaDescribedBy,
  className = '',
  onChange,
  onBlur,
}) => {
  const { t } = useTranslation();
  const fallbackId = useId();
  const selectId = id || `common-select-${fallbackId}`;
  const listboxId = `${selectId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom');

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionsListRef = useRef<HTMLDivElement | null>(null);

  const isInteractive = !disabled && !readOnly;
  const showSearch = searchable ?? options.length > 6;

  // Ghép thêm lựa chọn placeholder ở đầu nếu truyền placeholder và trong options chưa có value=""
  const hasExplicitEmptyOption = useMemo(
    () => options.some((opt) => String(opt.value) === ''),
    [options]
  );

  const selectedOption = useMemo(() => {
    if (value === undefined || value === null) {
      return options.find((opt) => String(opt.value) === '');
    }
    return options.find((opt) => String(opt.value) === String(value));
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const query = normalizeSearchText(searchTerm);
    return options.filter((opt) => normalizeSearchText(opt.label).includes(query));
  }, [options, searchTerm]);

  const hasValue = value !== undefined && value !== null && String(value) !== '';
  const canClear = clearable && isInteractive && hasValue;

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;
    const estimatedHeight = Math.min(options.length * 38 + (showSearch ? 52 : 12), 300);

    const shouldFlipUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    setPlacement(shouldFlipUp ? 'top' : 'bottom');

    setDropdownStyle({
      position: 'fixed',
      left: `${Math.max(8, rect.left)}px`,
      width: `${rect.width}px`,
      zIndex: 10050,
      ...(shouldFlipUp
        ? { bottom: `${viewportHeight - rect.top + 6}px` }
        : { top: `${rect.bottom + 6}px` }),
    });
  }, [options.length, showSearch]);

  const openMenu = useCallback(() => {
    if (!isInteractive) return;
    setSearchTerm('');
    const currentIdx = options.findIndex((opt) => String(opt.value) === String(value ?? ''));
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
    setIsOpen(true);
  }, [isInteractive, options, value]);

  const closeMenu = useCallback(
    (triggerBlur = true) => {
      setIsOpen(false);
      setSearchTerm('');
      if (triggerBlur) {
        onBlur?.();
      }
    },
    [onBlur]
  );

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = (e: Event) => {
      // Nếu scroll bên trong chính danh sách option của menu thì chỉ giữ nguyên
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, updatePosition]);

  // Tự động focus vào ô tìm kiếm và cuộn tới option đang chọn khi mở menu
  useEffect(() => {
    if (!isOpen) return;
    requestAnimationFrame(() => {
      if (showSearch && searchInputRef.current) {
        searchInputRef.current.focus({ preventScroll: true });
      }
      if (optionsListRef.current && highlightedIndex >= 0) {
        const activeEl = optionsListRef.current.querySelector<HTMLElement>(
          `[data-option-index="${highlightedIndex}"]`
        );
        activeEl?.scrollIntoView({ block: 'nearest' });
      }
    });
    // Chỉ chạy khi vừa mở menu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, showSearch]);

  // Đóng menu khi click ra ngoài
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        closeMenu(true);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, closeMenu]);

  const handleSelectOption = (opt: SelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    closeMenu(true);
    triggerRef.current?.focus();
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    onChange('');
    if (isOpen) {
      closeMenu(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isInteractive) return;

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        closeMenu(true);
        triggerRef.current?.focus();
        break;
      case 'ArrowDown': {
        e.preventDefault();
        if (filteredOptions.length === 0) break;
        let next = highlightedIndex + 1;
        while (next < filteredOptions.length && filteredOptions[next]?.disabled) {
          next++;
        }
        if (next < filteredOptions.length) {
          setHighlightedIndex(next);
          const el = optionsListRef.current?.querySelector<HTMLElement>(
            `[data-option-index="${next}"]`
          );
          el?.scrollIntoView({ block: 'nearest' });
        }
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        if (filteredOptions.length === 0) break;
        let prev = highlightedIndex - 1;
        while (prev >= 0 && filteredOptions[prev]?.disabled) {
          prev--;
        }
        if (prev >= 0) {
          setHighlightedIndex(prev);
          const el = optionsListRef.current?.querySelector<HTMLElement>(
            `[data-option-index="${prev}"]`
          );
          el?.scrollIntoView({ block: 'nearest' });
        }
        break;
      }
      case 'Enter': {
        e.preventDefault();
        const opt = filteredOptions[highlightedIndex];
        if (opt && !opt.disabled) {
          handleSelectOption(opt);
        }
        break;
      }
      case 'Tab':
        closeMenu(true);
        break;
      default:
        break;
    }
  };

  const displayLabel = selectedOption
    ? selectedOption.label
    : placeholder || t('common.select.placeholder', '-- Chọn --');
  const isShowingPlaceholder = !selectedOption || (!hasExplicitEmptyOption && String(value ?? '') === '');

  return (
    <div className={`common-select-container ${className}`.trim()}>
      {name && <input type="hidden" name={name} value={value ?? ''} required={required} />}
      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-invalid={isInvalid}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        onClick={() => (isOpen ? closeMenu(true) : openMenu())}
        onKeyDown={handleKeyDown}
        onBlur={(e) => {
          // Chỉ gọi onBlur khi không mở menu và focus không chuyển sang menu portal
          if (!isOpen && (!menuRef.current || !menuRef.current.contains(e.relatedTarget as Node))) {
            onBlur?.();
          }
        }}
        className={[
          'form-control',
          'common-select-trigger',
          isOpen ? 'is-open' : '',
          isInvalid ? 'is-invalid' : '',
          readOnly ? 'readonly-input cursor-not-allowed' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span
          className={`common-select-value ${isShowingPlaceholder ? 'is-placeholder' : ''}`.trim()}
          title={displayLabel}
        >
          {displayLabel}
        </span>

        <span className="common-select-indicators">
          {canClear && (
            <span
              role="button"
              tabIndex={-1}
              className="common-select-clear-btn"
              onClick={handleClear}
              title={t('common.action.clear', 'Xóa')}
            >
              <X size={13} />
            </span>
          )}
          <ChevronDown
            size={16}
            className={`common-select-chevron ${isOpen ? 'rotated' : ''}`.trim()}
          />
        </span>
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={dropdownStyle}
            className={`common-select-portal-menu placement-${placement} ${
              document.body.classList.contains('light-theme') ? 'light-theme' : ''
            }`.trim()}
            onKeyDown={handleKeyDown}
          >
            {showSearch && (
              <div className="common-select-search-box">
                <Search size={14} className="common-select-search-icon" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="common-select-search-input"
                  placeholder={t('common.select.searchPlaceholder', 'Tìm kiếm...')}
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setHighlightedIndex(0);
                  }}
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="common-select-search-clear"
                    onClick={() => {
                      setSearchTerm('');
                      setHighlightedIndex(0);
                      searchInputRef.current?.focus();
                    }}
                    tabIndex={-1}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            <div
              ref={optionsListRef}
              id={listboxId}
              role="listbox"
              className="common-select-options-list"
            >
              {!hasExplicitEmptyOption && placeholder && !searchTerm.trim() && !required && (
                <div
                  role="option"
                  aria-selected={!hasValue}
                  className={`common-select-option is-placeholder-option ${
                    !hasValue ? 'is-selected' : ''
                  }`}
                  onClick={() => handleSelectOption({ value: '', label: placeholder })}
                >
                  <span className="common-select-option-label">{placeholder}</span>
                  {!hasValue && <Check size={14} className="common-select-check-icon" />}
                </div>
              )}

              {filteredOptions.length === 0 ? (
                <div className="common-select-no-options">
                  {t('common.select.noOptions', 'Không có dữ liệu phù hợp')}
                </div>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected =
                    selectedOption !== undefined && String(opt.value) === String(selectedOption.value);
                  const isHighlighted = idx === highlightedIndex;

                  return (
                    <div
                      key={`${opt.value}-${idx}`}
                      role="option"
                      data-option-index={idx}
                      aria-selected={isSelected}
                      aria-disabled={opt.disabled}
                      className={[
                        'common-select-option',
                        isSelected ? 'is-selected' : '',
                        isHighlighted ? 'is-highlighted' : '',
                        opt.disabled ? 'is-disabled' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onMouseEnter={() => {
                        if (!opt.disabled) setHighlightedIndex(idx);
                      }}
                      onClick={() => handleSelectOption(opt)}
                    >
                      <span className="common-select-option-label" title={opt.label}>
                        {opt.label}
                      </span>
                      {isSelected && <Check size={14} className="common-select-check-icon" />}
                    </div>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default CommonSelect;
