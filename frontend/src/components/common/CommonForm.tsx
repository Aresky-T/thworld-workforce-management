import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { Info, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import useForm, { type UseFormReturn } from '@/hooks/useForm';
import type { FieldRuleItem, ValidateResult, ValidationSchema } from '@/utils/validate';
import { CommonSelect } from './CommonSelect';
import { CommonDatePicker } from './CommonDatePicker';
import CommonMultiSelect from './CommonMultiSelect';

export type FormFieldOption = {
  value: string | number;
  label: string;
  disabled?: boolean;
};

export type FormFieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'date'
  | 'time'
  | 'select'
  | 'multi-select'
  | 'textarea'
  | 'color'
  | 'checkbox';

export interface FormFieldConfig<T extends Record<string, any> = Record<string, any>> {
  /** Tên trường trong formData */
  name: keyof T & string;
  /** Nhãn hiển thị (hỗ trợ chuỗi tĩnh hoặc hàm động theo values) */
  label: string | ((values: T) => string);
  /** Loại ô nhập liệu (mặc định: 'text') */
  type?: FormFieldType;
  /** Placeholder hiển thị */
  placeholder?: string;
  /** Danh sách lựa chọn khi type === 'select' (hỗ trợ mảng tĩnh hoặc hàm động theo values) */
  options?: FormFieldOption[] | ((values: T) => FormFieldOption[]);
  /** Giá trị mặc định (nếu initialValues không truyền) */
  defaultValue?: any;
  /** Danh sách rule kiểm tra hợp lệ của trường này */
  rules?: FieldRuleItem<T>[];
  /** Có tiếp tục validate khi trường đang disabled hay không (mặc định: false) */
  validateWhenDisabled?: boolean;
  /** Độ rộng cột khi đặt trong grid nhiều cột (mặc định: 1) */
  colSpan?: 1 | 2 | 3;
  /** Đánh dấu trường này có bắt buộc không (hỗ trợ boolean tĩnh hoặc hàm động theo values) */
  required?: boolean | ((values: T) => boolean);
  /** Vô hiệu hóa trường (hỗ trợ boolean tĩnh hoặc hàm động theo values) */
  disabled?: boolean | ((values: T) => boolean);
  /** Chỉ đọc */
  readOnly?: boolean;
  /** Ẩn trường khỏi giao diện (hỗ trợ boolean tĩnh hoặc hàm động theo values) */
  hidden?: boolean | ((values: T) => boolean);
  /** Cho phép nút X xóa nhanh nội dung (hữu ích cho FilterPanel) */
  clearable?: boolean;
  /** Bật/tắt ô tìm kiếm nhanh trong dropdown khi type === 'select' (mặc định tự bật khi > 6 lựa chọn) */
  searchable?: boolean;
  /** Số thẻ hiển thị tối đa trong input, phần còn lại gom thành "+N" (mặc định: hiện hết) */
  maxTagCount?: number;
  /** Giới hạn số lựa chọn tối đa */
  maxSelected?: number;
  /** Hiện dòng "Chọn tất cả" ở đầu danh sách */
  showSelectAll?: boolean;
  /** Biến đổi giá trị trước khi lưu vào state (VD: (v) => v.toUpperCase()) */
  transform?: (value: any) => any;
  /** Dòng gợi ý nhỏ bên dưới input */
  hint?: string;
  /** Số dòng cho textarea */
  rows?: number;
  /** Step cho input number/time */
  step?: string | number;
  /** Min cho input number/date */
  min?: string | number;
  /** Max cho input number/date */
  max?: string | number;
  /** Class CSS bổ sung cho khối form-group */
  className?: string;
  /** Class CSS cho container lưới bên trong form */
  gridClassName?: string;
  /** ID của nhóm cha */
  groupId?: string;
  /** Render tùy chỉnh cho các trường đặc biệt */
  render?: (ctx: {
    value: any;
    error?: string;
    onChange: (val: any) => void;
    onBlur: () => void;
    values: T;
    disabled: boolean;
  }) => React.ReactNode;
}

export interface FormGroupConfig<T extends Record<string, any> = Record<string, any>> {
  /** Trường nhận diện đây là 1 group */
  kind: 'group';
  /** ID của group */
  id?: string;
  /** Tiêu đề nhóm */
  label?: string;
  /** Dòng mô tả/gợi ý hiển thị ở đầu nhóm */
  description?: string;
  /** Ẩn cả nhóm (hỗ trợ boolean tĩnh hoặc hàm động theo values) */
  hidden?: boolean | ((values: T) => boolean);
  /** Danh sách các input thuộc group */
  fields: FormFieldConfig<T>[];
  /** Số cột trên lưới group */
  columns?: number;
}

export type FormItemConfig<T extends Record<string, any> = Record<string, any>> =
  | FormFieldConfig<T>
  | FormGroupConfig<T>;

export type CommonFormFieldProps<T extends Record<string, any>> = Omit<
  FormFieldConfig<T>,
  'rules' | 'defaultValue'
>;

type FieldRenderFn = (fieldProps: CommonFormFieldProps<any>) => React.ReactNode;

const CommonFormFieldRenderContext = createContext<FieldRenderFn | null>(null);

/** Tham chiếu ổn định cho giá trị mặc định, tránh làm useMemo bị vô hiệu mỗi render */
const EMPTY_VALUES = {};
const EMPTY_FIELDS: never[] = [];
const IS_DEV = typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production';

/**
 * Component Field định nghĩa ở module-scope để giữ nguyên reference giữa các lần render,
 * đồng thời đọc hàm render từ Context thay vì truy cập ref trong quá trình render.
 */
function CommonFormBoundField<T extends Record<string, any>>(
  fieldProps: CommonFormFieldProps<T>
): React.ReactElement | null {
  const renderField = useContext(CommonFormFieldRenderContext);
  if (!renderField) return null;
  return renderField(fieldProps) as React.ReactElement | null;
}

function isGroupConfig<T extends Record<string, any>>(
  item: FormFieldConfig<T> | FormGroupConfig<T>
): item is FormGroupConfig<T> {
  return 'kind' in item && item.kind === 'group';
}

/** Trải phẳng danh sách (field lẻ + group) thành danh sách field */
function flattenFields<T extends Record<string, any>>(
  items: FormItemConfig<T>[]
): FormFieldConfig<T>[] {
  return items.flatMap((i, idx) => {
    if (isGroupConfig(i)) {
      const groupId = i.id || `group-${idx}`;
      return i.fields.map((f) => {
        f.groupId = groupId;
        return f;
      });
    }
    i.groupId = `group-${idx}`;
    return [i];
  });
}

export interface CommonFormRef<T extends Record<string, any> = Record<string, any>> {
  /** Kích hoạt validate và gọi onSubmit (dùng cho nút Lưu của Modal) */
  submit: () => Promise<boolean>;
  /** Đặt lại form về giá trị ban đầu hoặc giá trị mới */
  reset: (nextValues?: T) => void;
  /** Chạy kiểm tra toàn bộ form và trả về kết quả */
  validate: () => ValidateResult<T>;
  /** Lấy toàn bộ giá trị hiện tại của form */
  getValues: () => T;
  /** Gán giá trị cho 1 trường */
  setFieldValue: <K extends keyof T>(field: K, value: T[K]) => void;
  /** Gán nhiều giá trị cho form */
  setValues: React.Dispatch<React.SetStateAction<T>>;
  /** Gán lỗi thủ công (VD: lỗi trả về từ API backend) */
  setErrors: React.Dispatch<React.SetStateAction<Partial<Record<keyof T, string>>>>;
  /** Trạng thái form đã bị chỉnh sửa so với ban đầu hay chưa */
  isDirty: boolean;
  /** Trạng thái form đang thực thi onSubmit bất đồng bộ */
  isSubmitting: boolean;
}

export interface CommonFormRenderContext<T extends Record<string, any>> extends UseFormReturn<T> {
  /** Component Field gắn sẵn vào ngữ cảnh của form hiện tại (giữ nguyên reference giữa các lần render) */
  Field: React.FC<CommonFormFieldProps<T>>;
  /** Hàm render trực tiếp 1 trường theo cấu hình */
  renderField: (fieldProps: CommonFormFieldProps<T>) => React.ReactNode;
}

export interface CommonFormProps<T extends Record<string, any> = Record<string, any>> {
  /** Instance form truyền từ bên ngoài (chế độ Headless - khuyên dùng khi cần đọc values/isDirty hoặc Modal nhiều tab) */
  form?: UseFormReturn<T>;
  /** Giá trị khởi tạo của form, nếu không truyền thì sẽ sử dụng defaultValue của từng trường */
  initialValues?: Partial<T>;
  /** Khai báo danh sách các trường hoặc nhóm các trường (chế độ Config-driven) */
  fields?: FormItemConfig<T>[];
  /** Schema validate độc lập (dùng khi truyền custom children hoặc kết hợp với fields) */
  schema?: ValidationSchema<T>;
  /** Số cột trên lưới form (mặc định: 1). Nếu = 2 sẽ tự chia 2 cột giống .form-row */
  columns?: 1 | 2 | 3;
  /** Độ rộng tối thiểu mỗi input khi dùng chế độ grid auto-fit */
  minColWidth?: string;
  /** Hàm chuẩn hóa dữ liệu trước khi gọi onSubmit */
  normalize?: (values: T) => T;
  /** Callback khi form hợp lệ và được submit */
  onSubmit?: (values: T) => void | Promise<void>;
  /** Callback khi validate thất bại lúc submit */
  onValidationError?: (result: ValidateResult<T>) => void;
  /** Callback mỗi khi giá trị trong form thay đổi (sau khi đã qua transform) */
  onValuesChange?: (values: T) => void;
  /** Callback mỗi khi trạng thái isDirty thay đổi */
  onDirtyChange?: (isDirty: boolean) => void;
  /** Tự động cập nhật state khi initialValues thay đổi (mặc định: true) */
  enableReinitialize?: boolean;
  /** Tự động validate khi đang gõ nếu trường đó đã có lỗi (mặc định: true) */
  validateOnChange?: boolean;
  /** Tự động validate khi rời ô input - onBlur (mặc định: true) */
  validateOnBlur?: boolean;
  /** Bắn thêm toast.error(firstError) khi submit không hợp lệ (mặc định: false) */
  showToastOnError?: boolean;
  /** Khóa toàn bộ các trường trong form */
  readOnly?: boolean;
  /** Class CSS cho thẻ <form> */
  className?: string;
  /** Class CSS cho container lưới bên trong form */
  gridClassName?: string;
  /** Id của thẻ <form> */
  id?: string;
  /** Nội dung con tùy biến hoặc render-prop */
  children?: React.ReactNode | ((context: CommonFormRenderContext<T>) => React.ReactNode);
}

function CommonFormInner<T extends Record<string, any> = Record<string, any>>(
  {
    form: externalForm,
    initialValues = EMPTY_VALUES as Partial<T>,
    fields = EMPTY_FIELDS as FormItemConfig<T>[],
    schema: externalSchema,
    columns = 1,
    minColWidth = '300px',
    normalize,
    onSubmit,
    onValidationError,
    onValuesChange,
    onDirtyChange,
    enableReinitialize = true,
    validateOnChange = true,
    validateOnBlur = true,
    showToastOnError = false,
    readOnly = false,
    className = 'form-container',
    gridClassName = 'form-group',
    id,
    children,
  }: CommonFormProps<T>,
  ref: React.ForwardedRef<CommonFormRef<T>>
) {
  const { t } = useTranslation();
  const formElementRef = useRef<HTMLFormElement | null>(null);
  const flattedFields = useMemo<FormFieldConfig<T>[]>(() => flattenFields(fields), [fields]);

  // Gộp initialValues với defaultValue từ danh sách fields
  const mergedInitialValues = useMemo<T>(() => {
    const init: Record<string, any> = { ...initialValues };
    for (const f of flattedFields) {
      if (init[f.name] === undefined) {
        init[f.name] = f.defaultValue ?? (f.type === 'checkbox' ? false : '');
      }
    }
    return init as T;
  }, [flattedFields, initialValues]);

  // Tự động tổng hợp ValidationSchema từ cả `fields` và `schema` truyền ngoài (kèm trạng thái hidden/disabled)
  const mergedSchema = useMemo<ValidationSchema<T>>(() => {
    const combinedSchema = { ...(externalSchema ?? {}) } as ValidationSchema<T>;
    const combinedValues = externalForm?.values ?? mergedInitialValues.values;
    const seen = new Set<string>();

    for (const f of flattedFields) {
      if (IS_DEV) {
        if (seen.has(f.name)) console.warn(`[CommonForm] Trùng field name: ${f.name}`);
        seen.add(f.name);
      }

      const existing = combinedSchema[f.name];
      const existingRules = existing ? (Array.isArray(existing) ? existing : existing.rules) : [];
      const resolvedLabel = typeof f.label === 'function' ? String(f.name) : f.label;

      const baseRules = f.rules ?? [];
      let fieldRules: FieldRuleItem<T>[] = baseRules;

      if (f.required !== undefined) {
        const isRequired =
          typeof f.required === 'function' ? f.required(combinedValues) : f.required;
        const hasRequired = baseRules.some((r) => r.rule === 'REQUIRED');
        if (isRequired && !hasRequired) {
          fieldRules = [...baseRules, { rule: 'REQUIRED' }];
        } else if (!isRequired && hasRequired) {
          fieldRules = baseRules.filter((r) => r.rule !== 'REQUIRED');
        }
      }

      if (
        fieldRules.length > 0 ||
        existingRules.length > 0 ||
        resolvedLabel ||
        f.hidden !== undefined ||
        f.disabled !== undefined ||
        readOnly
      ) {
        combinedSchema[f.name] = {
          label: (!Array.isArray(existing) && existing?.label) || resolvedLabel || String(f.name),
          rules: [...existingRules, ...fieldRules],
          hidden: f.hidden,
          disabled: readOnly ? true : f.disabled,
          validateWhenDisabled: f.validateWhenDisabled,
        };
      }
    }
    return combinedSchema;
  }, [externalSchema, flattedFields, readOnly, externalForm?.values, mergedInitialValues.values]);

  const focusFirstInvalidField = () => {
    requestAnimationFrame(() => {
      const firstInvalid = formElementRef.current?.querySelector<HTMLElement>(
        '.is-invalid, [aria-invalid="true"]'
      );
      firstInvalid?.focus?.();
    });
  };

  const internalForm = useForm<T>({
    initialValues: mergedInitialValues,
    schema: mergedSchema,
    enableReinitialize: !externalForm && enableReinitialize,
    validateOnChange,
    validateOnBlur,
    showToastOnError,
    normalize,
    onValuesChange: externalForm ? undefined : onValuesChange,
    onDirtyChange: externalForm ? undefined : onDirtyChange,
    onSubmit,
    onValidationError: (result) => {
      focusFirstInvalidField();
      onValidationError?.(result);
    },
  });

  const form = externalForm ?? internalForm;

  // Đồng bộ mergedSchema vào externalForm (khi dùng chế độ headless form prop)
  useEffect(() => {
    if (externalForm) {
      externalForm.registerSchema(mergedSchema);
    }
  }, [externalForm, mergedSchema]);

  const {
    values,
    errors,
    isDirty,
    isSubmitting,
    setFieldValue,
    setValues,
    setErrors,
    handleChange,
    handleBlur,
    validate,
    reset,
    handleSubmit,
    isFieldRequired,
  } = form;

  // Nếu truyền externalForm nhưng vẫn gắn onValuesChange / onDirtyChange trên CommonForm
  const onValuesChangeRef = useRef(onValuesChange);
  useEffect(() => {
    onValuesChangeRef.current = onValuesChange;
  }, [onValuesChange]);
  const isFirstExternalValRender = useRef(true);
  useEffect(() => {
    if (!externalForm) return;
    if (isFirstExternalValRender.current) {
      isFirstExternalValRender.current = false;
      return;
    }
    onValuesChangeRef.current?.(values);
  }, [externalForm, values]);

  const onDirtyChangeRef = useRef(onDirtyChange);
  useEffect(() => {
    onDirtyChangeRef.current = onDirtyChange;
  }, [onDirtyChange]);
  const isFirstExternalDirtyRender = useRef(true);
  useEffect(() => {
    if (!externalForm) return;
    if (isFirstExternalDirtyRender.current) {
      isFirstExternalDirtyRender.current = false;
      return;
    }
    onDirtyChangeRef.current?.(isDirty);
  }, [externalForm, isDirty]);

  useImperativeHandle(
    ref,
    () => ({
      submit: () => handleSubmit(),
      reset,
      validate: () => validate(),
      getValues: () => values,
      setFieldValue,
      setValues,
      setErrors,
      isDirty,
      isSubmitting,
    }),
    [
      handleSubmit,
      isDirty,
      isSubmitting,
      reset,
      setErrors,
      setFieldValue,
      setValues,
      validate,
      values,
    ]
  );

  const renderSingleField = useCallback(
    (fieldCfg: CommonFormFieldProps<T>) => {
      const isHidden =
        typeof fieldCfg.hidden === 'function' ? fieldCfg.hidden(values) : Boolean(fieldCfg.hidden);

      if (isHidden) return null;

      const fieldName = fieldCfg.name;
      const fieldType = fieldCfg.type || 'text';
      const resolvedLabel =
        typeof fieldCfg.label === 'function' ? fieldCfg.label(values) : fieldCfg.label;
      const resolvedOptions =
        typeof fieldCfg.options === 'function' ? fieldCfg.options(values) : fieldCfg.options;

      const rawValue = values[fieldName];
      const currentValue = rawValue ?? (fieldType === 'checkbox' ? false : '');
      const inputValue: string | number =
        typeof rawValue === 'number' ? rawValue : String(rawValue ?? '');

      const inputValueArr: Array<string | number> = Array.isArray(rawValue)
        ? Array.of(rawValue)
        : [];
      const errorMsg = errors[fieldName];

      const isRequired =
        fieldCfg.required !== undefined
          ? typeof fieldCfg.required === 'function'
            ? fieldCfg.required(values)
            : Boolean(fieldCfg.required)
          : isFieldRequired(fieldName);

      const isDisabled =
        readOnly ||
        (typeof fieldCfg.disabled === 'function'
          ? fieldCfg.disabled(values)
          : Boolean(fieldCfg.disabled));

      const hasClearBtn =
        Boolean(fieldCfg.clearable) &&
        !isDisabled &&
        !fieldCfg.readOnly &&
        fieldType !== 'select' &&
        fieldType !== 'multi-select' &&
        fieldType !== 'date' &&
        fieldType !== 'checkbox' &&
        String(inputValue).length > 0;

      const spanStyle: React.CSSProperties | undefined =
        fieldCfg.colSpan && fieldCfg.colSpan > 1
          ? { gridColumn: `span ${fieldCfg.colSpan}` }
          : undefined;

      const inputId = `${id ? `${id}-` : ''}form-field-${String(fieldName)}`;
      const hintId = `${inputId}-hint`;
      const errorId = `${inputId}-error`;
      const describedBy = errorMsg ? errorId : fieldCfg.hint ? hintId : undefined;

      return (
        <div
          key={String(fieldName)}
          className={`form-item ${fieldCfg.className || ''}`.trim()}
          style={spanStyle}
        >
          {fieldType !== 'checkbox' && resolvedLabel && (
            <label htmlFor={inputId} title={resolvedLabel}>
              {resolvedLabel}
              {isRequired && <span className="required-asterisk">*</span>}
            </label>
          )}

          {fieldCfg.render ? (
            fieldCfg.render({
              value: currentValue,
              error: errorMsg,
              onChange: (val) => {
                const nextVal = fieldCfg.transform ? fieldCfg.transform(val) : val;
                setFieldValue(fieldName, nextVal);
              },
              onBlur: handleBlur(fieldName),
              values,
              disabled: isDisabled,
            })
          ) : fieldType === 'select' ? (
            <CommonSelect
              id={inputId}
              name={String(fieldName)}
              required={isRequired}
              isInvalid={Boolean(errorMsg)}
              ariaDescribedBy={describedBy}
              value={inputValue}
              options={resolvedOptions}
              placeholder={fieldCfg.placeholder}
              disabled={isDisabled}
              readOnly={fieldCfg.readOnly}
              clearable={fieldCfg.clearable}
              searchable={fieldCfg.searchable}
              onChange={(rawSelected) => {
                const matchedOption = resolvedOptions?.find(
                  (opt) => String(opt.value) === String(rawSelected)
                );
                const typedVal =
                  matchedOption && typeof matchedOption.value === 'number'
                    ? matchedOption.value
                    : rawSelected;
                const finalVal = fieldCfg.transform ? fieldCfg.transform(typedVal) : typedVal;
                setFieldValue(fieldName, finalVal as T[keyof T & string]);
              }}
              onBlur={handleBlur(fieldName)}
            />
          ) : fieldType === 'multi-select' ? (
            <CommonMultiSelect
              id={inputId}
              name={String(fieldName)}
              required={isRequired}
              isInvalid={Boolean(errorMsg)}
              ariaDescribedBy={describedBy}
              value={inputValueArr}
              options={resolvedOptions}
              placeholder={fieldCfg.placeholder}
              disabled={isDisabled}
              readOnly={fieldCfg.readOnly}
              clearable={fieldCfg.clearable}
              searchable={fieldCfg.searchable}
              showSelectAll={fieldCfg.showSelectAll}
              maxSelected={fieldCfg.maxSelected}
              maxTagCount={fieldCfg.maxTagCount}
              onChange={(selected) => {
                const finalVal = fieldCfg.transform
                  ? selected.map((v) => fieldCfg.transform!(v))
                  : selected;
                setFieldValue(fieldName, finalVal as T[keyof T & string]);
              }}
              onBlur={handleBlur(fieldName)}
            />
          ) : fieldType === 'date' || fieldType === 'time' ? (
            <CommonDatePicker
              id={inputId}
              name={String(fieldName)}
              mode={fieldType}
              required={isRequired}
              isInvalid={Boolean(errorMsg)}
              ariaDescribedBy={describedBy}
              placeholder={fieldCfg.placeholder}
              value={String(inputValue)}
              disabled={isDisabled}
              readOnly={fieldCfg.readOnly}
              clearable={fieldCfg.clearable ?? !isRequired}
              min={fieldCfg.min}
              max={fieldCfg.max}
              step={fieldCfg.step}
              onChange={(nextDateStr) => {
                const finalVal = fieldCfg.transform ? fieldCfg.transform(nextDateStr) : nextDateStr;
                setFieldValue(fieldName, finalVal as T[keyof T & string]);
              }}
              onBlur={handleBlur(fieldName)}
            />
          ) : fieldType === 'textarea' ? (
            <textarea
              id={inputId}
              name={String(fieldName)}
              rows={fieldCfg.rows ?? 3}
              required={isRequired}
              aria-invalid={Boolean(errorMsg)}
              aria-describedby={describedBy}
              className={`form-control ${errorMsg ? 'is-invalid' : ''}`.trim()}
              placeholder={fieldCfg.placeholder || resolvedLabel}
              value={inputValue}
              disabled={isDisabled}
              readOnly={fieldCfg.readOnly}
              onChange={handleChange(fieldName, fieldCfg.transform)}
              onBlur={handleBlur(fieldName)}
            />
          ) : fieldType === 'checkbox' ? (
            <label className="mandatory-toggle" htmlFor={inputId}>
              <input
                id={inputId}
                name={String(fieldName)}
                type="checkbox"
                required={isRequired}
                aria-invalid={Boolean(errorMsg)}
                aria-describedby={describedBy}
                checked={Boolean(rawValue)}
                disabled={isDisabled}
                onChange={handleChange(fieldName)}
                onBlur={handleBlur(fieldName)}
              />
              <span>
                {resolvedLabel}
                {isRequired && <span className="required-asterisk">*</span>}
              </span>
            </label>
          ) : (
            <div className={`filter-input-wrapper ${hasClearBtn ? 'has-clear' : ''}`.trim()}>
              <input
                id={inputId}
                name={String(fieldName)}
                type={fieldType}
                required={isRequired}
                aria-invalid={Boolean(errorMsg)}
                aria-describedby={describedBy}
                className={`form-control ${errorMsg ? 'is-invalid' : ''}`.trim()}
                placeholder={fieldCfg.placeholder || resolvedLabel}
                value={inputValue}
                disabled={isDisabled}
                readOnly={fieldCfg.readOnly}
                step={fieldCfg.step}
                min={fieldCfg.min}
                max={fieldCfg.max}
                style={
                  fieldType === 'color'
                    ? { height: '38px', padding: '2px', cursor: 'pointer' }
                    : undefined
                }
                onChange={handleChange(fieldName, fieldCfg.transform)}
                onBlur={handleBlur(fieldName)}
              />
              {hasClearBtn && (
                <button
                  type="button"
                  className="filter-clear-field-btn"
                  onClick={() => {
                    setFieldValue(fieldName, '' as any);
                  }}
                  title={t('common.action.clear', 'Xóa')}
                  tabIndex={-1}
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          {fieldCfg.hint && !errorMsg && (
            <small id={hintId} className="form-hint">
              {fieldCfg.hint}
            </small>
          )}
          {errorMsg && (
            <div id={errorId} className="form-error-text">
              {errorMsg}
            </div>
          )}
        </div>
      );
    },
    [errors, handleBlur, handleChange, isFieldRequired, readOnly, setFieldValue, t, values, id]
  );

  // const gridStyle: React.CSSProperties | undefined = useMemo(
  //   () =>
  //     minColWidth
  //       ? ({ '--grid-col-min': minColWidth } as React.CSSProperties)
  //       : columns > 1
  //         ? {
  //             display: 'grid',
  //             gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
  //             gap: '0 1rem',
  //           }
  //         : undefined,
  //   [columns, minColWidth]
  // );

  const gridStyle2: React.CSSProperties | undefined = useMemo(
    () =>
      ({
        display: 'grid',
        gridTemplateColumns: `repeat(${columns ?? 1}, minmax(0, 1fr)`,
        gap: '1.25rem 1rem',
        alignItems: 'flex-start',
        ...(minColWidth && {
          '--grid-col-min': minColWidth,
        }),
      }) as React.CSSProperties,
    [columns, minColWidth]
  );

  const renderSingleGroupFields = useCallback(
    (groupCfg: FormGroupConfig<T>, key: React.Key) => {
      const isGroupHidden =
        typeof groupCfg.hidden === 'function' ? groupCfg.hidden(values) : Boolean(groupCfg.hidden);
      if (isGroupHidden) return null;

      // Ẩn cả group nếu mọi field bên trong đều đang ẩn
      const visibleFields = groupCfg.fields.filter((f) =>
        typeof f.hidden === 'function' ? !f.hidden(values) : !f.hidden
      );
      if (visibleFields.length === 0) return null;

      return (
        <fieldset
          key={key}
          className="glass-panel"
          style={{
            padding: '1.25rem',
            border: '1px dashed var(--border-color)',
            minWidth: 0,
            display: 'grid',
            gridColumn: '1 / -1',
          }}
        >
          {groupCfg.label && <legend className="form-group-legend">{groupCfg.label}</legend>}
          {groupCfg.description && (
            <div
              style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                display: 'flex',
                gap: '6px',
                alignItems: 'flex-start',
                marginBottom: '1rem',
              }}
            >
              <Info
                size={14}
                className="text-primary"
                style={{ flexShrink: 0, marginTop: '1px' }}
              />
              <span>{groupCfg.description}</span>
            </div>
          )}
          <div
            className={gridClassName}
            style={{
              ...gridStyle2,
              gridTemplateColumns: `repeat(${groupCfg.columns ?? 1}, minmax(0, 1fr)`,
            }}
          >
            {visibleFields.map((f) => renderSingleField(f))}
          </div>
        </fieldset>
      );
    },
    [renderSingleField, values, gridClassName, gridStyle2]
  );

  const TypedBoundField = CommonFormBoundField as React.FC<CommonFormFieldProps<T>>;

  return (
    <CommonFormFieldRenderContext.Provider value={renderSingleField as FieldRenderFn}>
      <form
        id={id}
        ref={formElementRef}
        className={className}
        onSubmit={(e) => {
          if (externalForm && onSubmit && !externalForm.isSubmitting) {
            e.preventDefault();
            const result = externalForm.validate();
            if (!result.isValid) {
              focusFirstInvalidField();
              onValidationError?.(result);
              return;
            }
            onSubmit(normalize ? normalize(externalForm.values) : externalForm.values);
            return;
          }
          handleSubmit(e);
        }}
        noValidate
      >
        {fields.length > 0 && (
          <div className={gridClassName} style={gridStyle2}>
            {fields.map((f, index) =>
              isGroupConfig(f) ? renderSingleGroupFields(f, `group-${index}`) : renderSingleField(f)
            )}
          </div>
        )}

        {typeof children === 'function'
          ? children({ ...form, Field: TypedBoundField, renderField: renderSingleField })
          : children}
      </form>
    </CommonFormFieldRenderContext.Provider>
  );
}

export const CommonForm = forwardRef(CommonFormInner) as <
  T extends Record<string, any> = Record<string, any>,
>(
  props: CommonFormProps<T> & { ref?: React.ForwardedRef<CommonFormRef<T>> }
) => React.ReactElement;

export default CommonForm;
