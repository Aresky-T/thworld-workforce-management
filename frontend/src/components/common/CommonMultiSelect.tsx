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

export interface MultiSelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export type MultiSelectValue = Array<string | number>;

export interface CommonMultiSelectProps {
  id?: string;
  name?: string;
  value: MultiSelectValue | undefined | null;
  options?: MultiSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  clearable?: boolean;
  searchable?: boolean;
  isInvalid?: boolean;
  /** Số thẻ hiển thị tối đa trong input, phần còn lại gom thành "+N" (mặc định: hiện hết) */
  maxTagCount?: number;
  /** Giới hạn số lựa chọn tối đa */
  maxSelected?: number;
  /** Hiện dòng "Chọn tất cả" ở đầu danh sách */
  showSelectAll?: boolean;
  ariaDescribedBy?: string;
  className?: string;
  onChange: (value: MultiSelectValue) => void;
  onBlur?: () => void;
}

function normalizeSearchText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export const CommonMultiSelect: React.FC<CommonMultiSelectProps> = ({
  id,
  name,
  value,
  options = [],
  placeholder,
  disabled = false,
  readOnly = false,
  required = false,
  clearable = true,
  searchable,
  isInvalid = false,
  maxTagCount,
  maxSelected,
  showSelectAll = false,
  ariaDescribedBy,
  className = '',
  onChange,
  onBlur,
}) => {
  const { t } = useTranslation();
  const fallbackId = useId();
  const selectId = id || `common-multi-select-${fallbackId}`;
  const listboxId = `${selectId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom');

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionsListRef = useRef<HTMLDivElement | null>(null);

  const isInteractive = !disabled && !readOnly;
  const showSearch = searchable ?? options.length > 6;

  const selectedValues = useMemo<MultiSelectValue>(() => value ?? [], [value]);
  const selectedKeys = useMemo(
    () => new Set(selectedValues.map((v) => String(v))),
    [selectedValues]
  );

  // Giữ đúng thứ tự người dùng đã chọn; bỏ qua giá trị không còn trong options
  const selectedOptions = useMemo(
    () =>
      selectedValues
        .map((v) => options.find((opt) => String(opt.value) === String(v)))
        .filter((opt): opt is MultiSelectOption => !!opt),
    [selectedValues, options]
  );

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const query = normalizeSearchText(searchTerm);
    return options.filter((opt) => normalizeSearchText(opt.label).includes(query));
  }, [options, searchTerm]);

  const reachedMax = maxSelected !== undefined && selectedValues.length >= maxSelected;
  const canClear = clearable && isInteractive && selectedValues.length > 0;

  const visibleTags =
    maxTagCount !== undefined ? selectedOptions.slice(0, maxTagCount) : selectedOptions;
  const hiddenCount = selectedOptions.length - visibleTags.length;

  /* ---------- Vị trí dropdown ---------- */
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

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    // Trigger cao lên/thấp xuống khi thẻ xuống dòng -> cập nhật lại vị trí menu
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && triggerRef.current) {
      observer = new ResizeObserver(() => updatePosition());
      observer.observe(triggerRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      observer?.disconnect();
    };
  }, [isOpen, updatePosition]);

  /* ---------- Mở / đóng ---------- */
  const openMenu = useCallback(() => {
    if (!isInteractive) return;
    setSearchTerm('');
    const firstSelected = options.findIndex((opt) => selectedKeys.has(String(opt.value)));
    setHighlightedIndex(firstSelected >= 0 ? firstSelected : 0);
    setIsOpen(true);
  }, [isInteractive, options, selectedKeys]);

  const closeMenu = useCallback(
    (triggerBlur = true) => {
      setIsOpen(false);
      setSearchTerm('');
      if (triggerBlur) onBlur?.();
    },
    [onBlur]
  );

  useEffect(() => {
    if (!isOpen) return;
    requestAnimationFrame(() => {
      if (showSearch && searchInputRef.current) {
        searchInputRef.current.focus({ preventScroll: true });
      }
      if (optionsListRef.current && highlightedIndex >= 0) {
        optionsListRef.current
          .querySelector<HTMLElement>(`[data-option-index="${highlightedIndex}"]`)
          ?.scrollIntoView({ block: 'nearest' });
      }
    });
    // Chỉ chạy khi vừa mở menu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, showSearch]);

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

  /* ---------- Thao tác chọn ---------- */
  const toggleOption = (opt: MultiSelectOption) => {
    if (opt.disabled) return;
    const key = String(opt.value);
    if (selectedKeys.has(key)) {
      onChange(selectedValues.filter((v) => String(v) !== key));
    } else {
      if (reachedMax) return;
      onChange([...selectedValues, opt.value]);
    }
    // Giữ menu mở để chọn tiếp, focus lại ô tìm kiếm
    if (showSearch) searchInputRef.current?.focus({ preventScroll: true });
  };

  const removeValue = (val: string | number) => {
    if (!isInteractive) return;
    onChange(selectedValues.filter((v) => String(v) !== String(val)));
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    onChange([]);
  };

  const selectableFiltered = useMemo(
    () => filteredOptions.filter((opt) => !opt.disabled),
    [filteredOptions]
  );
  const allFilteredSelected =
    selectableFiltered.length > 0 &&
    selectableFiltered.every((opt) => selectedKeys.has(String(opt.value)));

  const handleToggleAll = () => {
    if (allFilteredSelected) {
      const removeKeys = new Set(selectableFiltered.map((o) => String(o.value)));
      onChange(selectedValues.filter((v) => !removeKeys.has(String(v))));
      return;
    }
    const toAdd = selectableFiltered
      .filter((opt) => !selectedKeys.has(String(opt.value)))
      .map((opt) => opt.value);
    const merged = [...selectedValues, ...toAdd];
    onChange(maxSelected !== undefined ? merged.slice(0, maxSelected) : merged);
  };

  /* ---------- Bàn phím ---------- */
  const moveHighlight = (direction: 1 | -1) => {
    if (filteredOptions.length === 0) return;
    let idx = highlightedIndex + direction;
    while (idx >= 0 && idx < filteredOptions.length && filteredOptions[idx]?.disabled) {
      idx += direction;
    }
    if (idx >= 0 && idx < filteredOptions.length) {
      setHighlightedIndex(idx);
      optionsListRef.current
        ?.querySelector<HTMLElement>(`[data-option-index="${idx}"]`)
        ?.scrollIntoView({ block: 'nearest' });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isInteractive) return;

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu();
      } else if (e.key === 'Backspace' && selectedValues.length > 0) {
        onChange(selectedValues.slice(0, -1));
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
      case 'ArrowDown':
        e.preventDefault();
        moveHighlight(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        moveHighlight(-1);
        break;
      case 'Enter': {
        e.preventDefault();
        const opt = filteredOptions[highlightedIndex];
        if (opt) toggleOption(opt);
        break;
      }
      case 'Backspace':
        // Ô tìm kiếm đang trống -> xóa thẻ cuối cùng
        if (searchTerm === '' && selectedValues.length > 0) {
          onChange(selectedValues.slice(0, -1));
        }
        break;
      case 'Tab':
        closeMenu(true);
        break;
      default:
        break;
    }
  };

  const hasPlaceholderOnly = selectedOptions.length === 0;

  return (
    <div className={`common-select-container common-multi-select ${className}`.trim()}>
      {name &&
        selectedValues.map((v) => (
          <input key={String(v)} type="hidden" name={`${name}[]`} value={String(v)} />
        ))}

      <div
        ref={triggerRef}
        id={selectId}
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-invalid={isInvalid}
        aria-disabled={disabled}
        aria-required={required}
        aria-describedby={ariaDescribedBy}
        onClick={() => {
          if (!isInteractive) return;
          if (isOpen) closeMenu(true);
          else openMenu();
        }}
        onKeyDown={handleKeyDown}
        onBlur={(e) => {
          if (!isOpen && (!menuRef.current || !menuRef.current.contains(e.relatedTarget as Node))) {
            onBlur?.();
          }
        }}
        className={[
          'form-control',
          'common-select-trigger',
          'common-multi-select-trigger',
          isOpen ? 'is-open' : '',
          isInvalid ? 'is-invalid' : '',
          disabled ? 'is-disabled' : '',
          readOnly ? 'readonly-input cursor-not-allowed' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div className="common-multi-select-tags">
          {hasPlaceholderOnly && (
            <span className="common-select-value is-placeholder">
              {placeholder || t('common.select.placeholder', '-- Chọn --')}
            </span>
          )}

          {visibleTags.map((opt) => (
            <span key={String(opt.value)} className="common-select-tag" title={opt.label}>
              <span className="common-select-tag-label">{opt.label}</span>
              {isInteractive && !opt.disabled && (
                <span
                  role="button"
                  tabIndex={-1}
                  aria-label={t('common.action.remove', 'Bỏ chọn') + ` ${opt.label}`}
                  className="common-select-tag-remove"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeValue(opt.value);
                  }}
                >
                  <X size={11} />
                </span>
              )}
            </span>
          ))}

          {hiddenCount > 0 && (
            <span
              className="common-select-tag common-select-tag-more"
              title={selectedOptions
                .slice(visibleTags.length)
                .map((o) => o.label)
                .join(', ')}
            >
              +{hiddenCount}
            </span>
          )}
        </div>

        <span className="common-select-indicators">
          {canClear && (
            <span
              role="button"
              tabIndex={-1}
              className="common-select-clear-btn"
              onClick={handleClearAll}
              title={t('common.action.clearAll', 'Xóa tất cả')}
            >
              <X size={13} />
            </span>
          )}
          <ChevronDown
            size={16}
            className={`common-select-chevron ${isOpen ? 'rotated' : ''}`.trim()}
          />
        </span>
      </div>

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
              aria-multiselectable="true"
              className="common-select-options-list"
            >
              {showSelectAll && selectableFiltered.length > 0 && (
                <div
                  role="option"
                  aria-selected={allFilteredSelected}
                  className={`common-select-option is-select-all ${
                    allFilteredSelected ? 'is-selected' : ''
                  }`}
                  onClick={handleToggleAll}
                >
                  <span className="common-select-option-label">
                    {allFilteredSelected
                      ? t('common.select.deselectAll', 'Bỏ chọn tất cả')
                      : t('common.select.selectAll', 'Chọn tất cả')}
                  </span>
                  {allFilteredSelected && <Check size={14} className="common-select-check-icon" />}
                </div>
              )}

              {filteredOptions.length === 0 ? (
                <div className="common-select-no-options">
                  {t('common.select.noOptions', 'Không có dữ liệu phù hợp')}
                </div>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected = selectedKeys.has(String(opt.value));
                  const isHighlighted = idx === highlightedIndex;
                  const isBlockedByMax = reachedMax && !isSelected;

                  return (
                    <div
                      key={`${opt.value}-${idx}`}
                      role="option"
                      data-option-index={idx}
                      aria-selected={isSelected}
                      aria-disabled={opt.disabled || isBlockedByMax}
                      className={[
                        'common-select-option',
                        isSelected ? 'is-selected' : '',
                        isHighlighted ? 'is-highlighted' : '',
                        opt.disabled || isBlockedByMax ? 'is-disabled' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onMouseEnter={() => {
                        if (!opt.disabled) setHighlightedIndex(idx);
                      }}
                      onClick={() => toggleOption(opt)}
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

export default CommonMultiSelect;
