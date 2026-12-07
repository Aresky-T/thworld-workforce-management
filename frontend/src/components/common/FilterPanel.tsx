import { RotateCcw, Search, SlidersHorizontal, ChevronUp, ChevronDown, X } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import ValidateUtils, {
  type FieldRuleItem,
  type ValidationSchema,
} from '@/utils/validate';
import { CommonSelect } from './CommonSelect';
import { CommonDatePicker } from './CommonDatePicker';

export type FilterFieldOption = {
  value: string | number;
  label: string;
  disabled?: boolean;
};

export type FilterFieldConfig<T extends Record<string, any> = Record<string, any>> = {
  name: keyof T & string;
  label: string;
  type?: 'text' | 'select' | 'number' | 'date' | 'time' | 'email';
  placeholder?: string;
  options?: FilterFieldOption[];
  defaultValue?: any;
  clearable?: boolean;
  searchable?: boolean;
  min?: string | number;
  max?: string | number;
  /** Các rule validate cho trường lọc (tự động bỏ qua nếu để trống, trừ khi có REQUIRED/NOT_EMPTY) */
  rules?: FieldRuleItem<T>[];
  /** Biến đổi giá trị khi nhập (VD: (v) => v.toUpperCase()) */
  transform?: (val: any) => any;
};

type FilterPanelProps<T extends Record<string, any> = Record<string, any>> = {
  /** Cấu hình các trường tìm kiếm nhanh */
  fields?: FilterFieldConfig<T>[];
  /** Schema validate độc lập (tùy chọn) */
  schema?: ValidationSchema<T>;
  /** Giá trị filter ban đầu */
  initialValues?: Partial<T>;
  /** Callback khi submit tìm kiếm (chỉ gọi khi dữ liệu lọc hợp lệ) */
  onSearch?: (filters: T) => void;
  /** Callback khi bấm Reset */
  onReset?: () => void;
  /** Tuỳ biến form nếu không dùng fields declarative */
  children?: React.ReactNode;
  /** Label nút tìm kiếm */
  searchLabel?: string;
  /** Hiển thị nút Reset không */
  showReset?: boolean;
  /** Bắn thêm toast.error khi có lỗi validate bộ lọc */
  showToastOnError?: boolean;
  className?: string;
  /** Độ rộng tối thiểu mỗi cột trên grid (mặc định 210px) */
  minColWidth?: string;
  /** Cho phép thu gọn/mở rộng bộ lọc (mặc định tự bật khi có > 4 trường) */
  collapsible?: boolean;
  /** Khởi tạo ở trạng thái thu gọn */
  defaultCollapsed?: boolean;
  /** Tiêu đề bộ lọc (hiển thị trên thanh thu gọn) */
  title?: string;
};

export const FilterPanel = <T extends Record<string, any> = Record<string, any>>({
  fields = [],
  schema: externalSchema,
  initialValues = {} as Partial<T>,
  onSearch,
  onReset,
  children,
  searchLabel,
  showReset,
  showToastOnError = false,
  minColWidth = '210px',
  className = '',
  collapsible,
  defaultCollapsed = false,
  title,
}: FilterPanelProps<T>) => {
  const { t } = useTranslation();
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});

  const [formState, setFormState] = useState<Record<string, any>>(() => {
    const init: Record<string, any> = { ...initialValues };
    fields.forEach((f) => {
      if (init[f.name] === undefined) {
        init[f.name] = f.defaultValue ?? '';
      }
    });
    return init;
  });

  const mergedSchema = useMemo<ValidationSchema<T>>(() => {
    const combined = { ...(externalSchema || {}) } as ValidationSchema<T>;
    fields.forEach((f) => {
      const existing = combined[f.name];
      const existingRules = existing
        ? Array.isArray(existing)
          ? existing
          : existing.rules
        : [];
      const fieldRules = f.rules || [];

      if (fieldRules.length > 0 || existingRules.length > 0) {
        combined[f.name] = {
          label:
            (!Array.isArray(existing) && existing?.label) || f.label || String(f.name),
          rules: [...existingRules, ...fieldRules],
        };
      }
    });
    return combined;
  }, [externalSchema, fields]);

  const hasValidationRules = useMemo(
    () => Object.keys(mergedSchema).length > 0,
    [mergedSchema]
  );

  const activeFilterCount = useMemo(() => {
    return fields.reduce((count, f) => {
      const val = formState[f.name];
      const def = f.defaultValue ?? '';
      if (val !== undefined && val !== null && String(val).trim() !== '' && val !== def) {
        return count + 1;
      }
      return count;
    }, 0);
  }, [fields, formState]);

  const isCollapsible = collapsible ?? fields.length > 4;
  const isCompactRow = fields.length > 0 && fields.length <= 3 && !children;

  const handleChange = (name: keyof T & string, value: any, transform?: (v: any) => any) => {
    const finalVal = transform ? transform(value) : value;
    setFormState((prev) => {
      const next = { ...prev, [name]: finalVal };
      if (hasValidationRules && errors[name]) {
        const validator = ValidateUtils(next as T, mergedSchema);
        const fieldErr = validator.validateField(name);
        setErrors((prevErr) => {
          const nextErr = { ...prevErr };
          if (fieldErr) {
            nextErr[name] = fieldErr;
          } else {
            delete nextErr[name];
          }
          return nextErr;
        });
      }
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasValidationRules) {
      const validator = ValidateUtils(formState as T, mergedSchema);
      const result = validator.validate();
      setErrors(result.errorRecord);

      if (!result.isValid) {
        if (showToastOnError && result.firstError) {
          toast.error(result.firstError);
        }
        return;
      }
    }
    onSearch?.(formState as T);
  };

  const handleReset = () => {
    const cleared: Record<string, any> = {};
    fields.forEach((f) => {
      cleared[f.name] = f.defaultValue ?? '';
    });
    setFormState(cleared);
    setErrors({});
    onReset?.();
    onSearch?.(cleared as T);
  };

  return (
    <div
      className={`glass-panel search-panel mb-3 ${isCollapsed ? 'is-collapsed' : ''} ${className}`.trim()}
    >
      {isCollapsible && (
        <div className="filter-panel-header">
          <div className="filter-panel-title">
            <span className="filter-panel-title-icon">
              <SlidersHorizontal size={15} />
            </span>
            <span>{title || t('common.filter.title', 'Bộ lọc tìm kiếm')}</span>
            {activeFilterCount > 0 && (
              <span className="filter-active-badge">{activeFilterCount}</span>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            {isCollapsed && showReset && activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="filter-collapse-btn"
                title={t('common.action.reset', 'Đặt lại')}
              >
                <RotateCcw size={13} />
                <span>{t('common.action.reset', 'Đặt lại')}</span>
              </button>
            )}
            <button
              type="button"
              className="filter-collapse-btn"
              onClick={() => setIsCollapsed((prev) => !prev)}
            >
              <span>
                {isCollapsed
                  ? t('common.action.expand', 'Mở rộng')
                  : t('common.action.collapse', 'Thu gọn')}
              </span>
              {isCollapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
            </button>
          </div>
        </div>
      )}

      {!isCollapsed && (
        <form onSubmit={handleSubmit} noValidate>
          <div className={`filter-form-layout ${isCompactRow ? 'compact-row' : ''}`}>
            <div
              className="search-grid"
              style={{ '--filter-col-min': minColWidth } as React.CSSProperties}
            >
              {/* Render config-driven fields nếu có */}
              {fields.map((f) => {
                const currentValue = formState[f.name] ?? '';
                const errorMsg = errors[f.name];
                const isRequired = f.rules?.some(
                  (r) => r.rule === 'REQUIRED' || r.rule === 'NOT_EMPTY'
                );
                const hasTextValue =
                  f.type !== 'select' &&
                  f.type !== 'date' &&
                  String(currentValue).length > 0;

                return (
                  <div className="form-item mb-0" key={f.name}>
                    <label htmlFor={`filter-${f.name}`} title={f.label}>
                      {f.label}
                      {isRequired && <span className="required-asterisk">*</span>}
                    </label>
                    {f.type === 'select' ? (
                      <CommonSelect
                        id={`filter-${f.name}`}
                        name={f.name}
                        value={currentValue}
                        options={f.options}
                        placeholder={f.placeholder}
                        clearable={f.clearable ?? !isRequired}
                        searchable={f.searchable}
                        isInvalid={Boolean(errorMsg)}
                        onChange={(val) => handleChange(f.name, val, f.transform)}
                      />
                    ) : f.type === 'date' || f.type === 'time' ? (
                      <CommonDatePicker
                        id={`filter-${f.name}`}
                        name={f.name}
                        mode={f.type}
                        value={String(currentValue)}
                        placeholder={f.placeholder}
                        clearable={f.clearable ?? !isRequired}
                        min={f.min}
                        max={f.max}
                        isInvalid={Boolean(errorMsg)}
                        onChange={(val) => handleChange(f.name, val, f.transform)}
                      />
                    ) : (
                      <div className={`filter-input-wrapper ${hasTextValue ? 'has-clear' : ''}`}>
                        <input
                          id={`filter-${f.name}`}
                          type={f.type || 'text'}
                          className={`form-control ${errorMsg ? 'is-invalid' : ''}`.trim()}
                          placeholder={f.placeholder || f.label}
                          value={currentValue}
                          onChange={(e) => handleChange(f.name, e.target.value, f.transform)}
                        />
                        {hasTextValue && (
                          <button
                            type="button"
                            className="filter-clear-field-btn"
                            onClick={() => handleChange(f.name, '')}
                            title={t('common.action.clear', 'Xóa')}
                            tabIndex={-1}
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                    )}
                    {errorMsg && <div className="form-error-text">{errorMsg}</div>}
                  </div>
                );
              })}

              {/* Render custom children nếu có */}
              {children}
            </div>

            {/* Action buttons */}
            <div className="filter-actions">
              <button type="submit" className="btn btn-primary d-flex align-items-center gap-2">
                <Search size={16} />
                <span className="text-nowrap">
                  {searchLabel || t('common.action.search', 'Tìm kiếm')}
                </span>
              </button>
              {showReset && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn btn-outline d-flex align-items-center gap-1"
                >
                  <RotateCcw size={15} />
                  <span className="text-nowrap">{t('common.action.reset', 'Đặt lại')}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default FilterPanel;
