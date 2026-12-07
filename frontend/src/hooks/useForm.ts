import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import ValidateUtils, {
  type FieldRuleItem,
  type ValidateResult,
  type ValidationSchema,
} from '@/utils/validate';

export interface UseFormOptions<T extends Record<string, any>> {
  /** Giá trị khởi tạo của form */
  initialValues: T;
  /** Schema cấu hình validate cho từng trường */
  schema?: ValidationSchema<T>;
  /** Tự động cập nhật lại state khi initialValues thay đổi (mặc định: true - rất tiện cho Modal) */
  enableReinitialize?: boolean;
  /** Tự động validate lại trường khi người dùng đang gõ nếu trường đó đã có lỗi (mặc định: true) */
  validateOnChange?: boolean;
  /** Tự động validate trường khi người dùng rời khỏi ô input - onBlur (mặc định: true) */
  validateOnBlur?: boolean;
  /** Hiển thị toast.error với lỗi đầu tiên khi submit thất bại (mặc định: false) */
  showToastOnError?: boolean;
  /** Hàm chuẩn hóa dữ liệu trước khi truyền vào onSubmit */
  normalize?: (values: T) => T;
  /** Callback chạy mỗi khi values thay đổi (sau khi đã áp dụng transform) */
  onValuesChange?: (values: T) => void;
  /** Callback chạy mỗi khi trạng thái isDirty thay đổi */
  onDirtyChange?: (isDirty: boolean) => void;
  /** Callback chạy khi form hợp lệ và được submit */
  onSubmit?: (values: T) => void | Promise<void>;
  /** Callback chạy khi submit nhưng form không hợp lệ */
  onValidationError?: (result: ValidateResult<T>) => void;
}

export interface UseFormReturn<T extends Record<string, any>> {
  values: T;
  errors: Partial<Record<keyof T, string>>;
  touched: Partial<Record<keyof T, boolean>>;
  isDirty: boolean;
  isSubmitting: boolean;
  setFieldValue: <K extends keyof T>(field: K, value: T[K]) => void;
  setValues: React.Dispatch<React.SetStateAction<T>>;
  setFieldError: (field: keyof T, message: string | undefined) => void;
  setErrors: React.Dispatch<React.SetStateAction<Partial<Record<keyof T, string>>>>;
  handleChange: (
    field: keyof T,
    transform?: (val: any) => any
  ) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  handleBlur: (field: keyof T) => () => void;
  validate: (customValues?: T) => ValidateResult<T>;
  validateField: (field: keyof T, customValues?: T) => string | null;
  reset: (nextValues?: T) => void;
  handleSubmit: (e?: React.FormEvent) => Promise<boolean>;
  isFieldRequired: (field: keyof T) => boolean;
  /** Đồng bộ schema từ CommonForm (khi dùng chế độ headless form prop kết hợp fields) */
  registerSchema: (runtimeSchema?: ValidationSchema<T>) => void;
}

export function useForm<T extends Record<string, any>>({
  initialValues,
  schema,
  enableReinitialize = true,
  validateOnChange = true,
  validateOnBlur = true,
  showToastOnError = false,
  normalize,
  onValuesChange,
  onDirtyChange,
  onSubmit,
  onValidationError,
}: UseFormOptions<T>): UseFormReturn<T> {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cho phép CommonForm đăng ký schema tổng hợp từ `fields` khi truyền `form` từ cha
  const [registeredSchema, setRegisteredSchema] = useState<ValidationSchema<T> | undefined>(
    undefined
  );
  const effectiveSchema = useMemo<ValidationSchema<T> | undefined>(() => {
    if (!schema && !registeredSchema) return undefined;
    return { ...(schema ?? {}), ...(registeredSchema ?? {}) } as ValidationSchema<T>;
  }, [schema, registeredSchema]);

  const registerSchema = useCallback((runtimeSchema?: ValidationSchema<T>) => {
    setRegisteredSchema((prev) => {
      if (prev === runtimeSchema) return prev;
      return runtimeSchema;
    });
  }, []);

  const initialSerialized = useMemo(() => JSON.stringify(initialValues), [initialValues]);
  const prevInitialSerializedRef = useRef<string>(initialSerialized);
  const [baselineSerialized, setBaselineSerialized] = useState<string>(initialSerialized);

  // Đồng bộ lại form state chỉ khi initialValues thực sự thay đổi nội dung
  useEffect(() => {
    if (enableReinitialize && prevInitialSerializedRef.current !== initialSerialized) {
      prevInitialSerializedRef.current = initialSerialized;
      setBaselineSerialized(initialSerialized);
      setValues(initialValues);
      setErrors({});
      setTouched({});
    }
  }, [enableReinitialize, initialSerialized, initialValues]);

  const isDirty = useMemo(
    () => JSON.stringify(values) !== baselineSerialized,
    [values, baselineSerialized]
  );

  const onValuesChangeRef = useRef(onValuesChange);
  useEffect(() => {
    onValuesChangeRef.current = onValuesChange;
  }, [onValuesChange]);
  const isFirstValuesRenderRef = useRef(true);

  useEffect(() => {
    if (isFirstValuesRenderRef.current) {
      isFirstValuesRenderRef.current = false;
      return;
    }
    onValuesChangeRef.current?.(values);
  }, [values]);

  const onDirtyChangeRef = useRef(onDirtyChange);
  useEffect(() => {
    onDirtyChangeRef.current = onDirtyChange;
  }, [onDirtyChange]);
  const isFirstDirtyRenderRef = useRef(true);

  useEffect(() => {
    if (isFirstDirtyRenderRef.current) {
      isFirstDirtyRenderRef.current = false;
      return;
    }
    onDirtyChangeRef.current?.(isDirty);
  }, [isDirty]);

  const validateField = useCallback(
    (field: keyof T, customValues?: T): string | null => {
      if (!effectiveSchema) return null;
      const targetValues = customValues ?? values;
      const validator = ValidateUtils(targetValues, effectiveSchema);
      const errorMsg = validator.validateField(field);

      setErrors((prev) => {
        if (prev[field] === (errorMsg ?? undefined)) return prev;
        const next = { ...prev };
        if (errorMsg) {
          next[field] = errorMsg;
        } else {
          delete next[field];
        }
        return next;
      });

      return errorMsg;
    },
    [effectiveSchema, values]
  );

  const validate = useCallback(
    (customValues?: T): ValidateResult<T> => {
      const targetValues = customValues ?? values;
      const validator = ValidateUtils(targetValues, effectiveSchema);
      const result = validator.validate();
      setErrors(result.errorRecord);
      return result;
    },
    [effectiveSchema, values]
  );

  const setFieldValue = useCallback(
    <K extends keyof T>(field: K, value: T[K]) => {
      setValues((prev) => {
        const next = { ...prev, [field]: value };
        if (validateOnChange && effectiveSchema && (errors[field] || touched[field])) {
          const validator = ValidateUtils(next, effectiveSchema);
          const errorMsg = validator.validateField(field);
          setErrors((prevErr) => {
            const nextErr = { ...prevErr };
            if (errorMsg) {
              nextErr[field] = errorMsg;
            } else {
              delete nextErr[field];
            }
            return nextErr;
          });
        }
        return next;
      });
    },
    [errors, effectiveSchema, touched, validateOnChange]
  );

  const setFieldError = useCallback((field: keyof T, message: string | undefined) => {
    setErrors((prev) => {
      const next = { ...prev };
      if (message) {
        next[field] = message;
      } else {
        delete next[field];
      }
      return next;
    });
  }, []);

  const handleChange = useCallback(
    (field: keyof T, transform?: (val: any) => any) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const target = e.target;
        let rawValue: any;

        if (target instanceof HTMLInputElement && target.type === 'checkbox') {
          rawValue = target.checked;
        } else if (target instanceof HTMLInputElement && target.type === 'number') {
          rawValue = target.value === '' ? '' : Number(target.value);
        } else {
          rawValue = target.value;
        }

        const finalValue = transform ? transform(rawValue) : rawValue;
        setFieldValue(field, finalValue);
      },
    [setFieldValue]
  );

  const handleBlur = useCallback(
    (field: keyof T) => () => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      if (validateOnBlur && effectiveSchema) {
        validateField(field);
      }
    },
    [effectiveSchema, validateField, validateOnBlur]
  );

  const reset = useCallback(
    (nextValues?: T) => {
      const target = nextValues ?? initialValues;
      const serialized = JSON.stringify(target);
      prevInitialSerializedRef.current = JSON.stringify(initialValues);
      setBaselineSerialized(serialized);
      setValues(target);
      setErrors({});
      setTouched({});
    },
    [initialValues]
  );

  const handleSubmit = useCallback(
    async (e?: React.FormEvent): Promise<boolean> => {
      e?.preventDefault();

      const submitValues = normalize ? normalize(values) : values;
      const result = validate(submitValues);
      if (!result.isValid) {
        if (showToastOnError && result.firstError) {
          toast.error(result.firstError);
        }
        onValidationError?.(result);
        return false;
      }

      if (onSubmit) {
        try {
          setIsSubmitting(true);
          await onSubmit(submitValues);
        } finally {
          setIsSubmitting(false);
        }
      }
      return true;
    },
    [normalize, onSubmit, onValidationError, showToastOnError, validate, values]
  );

  const isFieldRequired = useCallback(
    (field: keyof T): boolean => {
      if (!effectiveSchema || !effectiveSchema[field]) return false;
      const cfg = effectiveSchema[field];
      const rules: FieldRuleItem<T>[] = Array.isArray(cfg) ? cfg : cfg.rules;
      return rules.some((r) => r.rule === 'REQUIRED' || r.rule === 'NOT_EMPTY');
    },
    [effectiveSchema]
  );

  return {
    values,
    errors,
    touched,
    isDirty,
    isSubmitting,
    setFieldValue,
    setValues,
    setFieldError,
    setErrors,
    handleChange,
    handleBlur,
    validate,
    validateField,
    reset,
    handleSubmit,
    isFieldRequired,
    registerSchema,
  };
}

export interface UseFormModalGuardOptions<T extends Record<string, any>> {
  form: UseFormReturn<T>;
  guardId: string;
  /** Cờ dirty bổ sung từ state bên ngoài form (VD: danh sách skills) */
  extraDirty?: boolean;
  confirmDiscardMessage?: string;
  onClose: () => void;
  /** Callback dọn dẹp state phụ bên ngoài form khi reset hoặc hủy thay đổi */
  onResetExtra?: () => void;
}

export interface UseFormModalGuardReturn {
  isDirty: boolean;
  guardId: string;
  showConfirmDiscardChanges: boolean;
  confirmDiscardMessage?: string;
  onDiscardChanges: () => void;
  onClose: () => void;
  onSubmit: () => void;
  onReset: () => void;
}

/** Tích hợp `guard` props cho Modal component khi form có sự thay đổi giữ liệu */
export function useFormModalGuard<T extends Record<string, any>>({
  form,
  guardId,
  extraDirty = false,
  confirmDiscardMessage,
  onClose,
  onResetExtra,
}: UseFormModalGuardOptions<T>): UseFormModalGuardReturn {
  const isDirty = form.isDirty || Boolean(extraDirty);

  const handleResetAll = useCallback(() => {
    form.reset();
    onResetExtra?.();
  }, [form, onResetExtra]);

  const handleClose = useCallback(() => {
    handleResetAll();
    onClose();
  }, [handleResetAll, onClose]);

  const handleSubmit = useCallback(() => {
    form.handleSubmit();
  }, [form]);

  return {
    isDirty,
    guardId,
    showConfirmDiscardChanges: isDirty,
    confirmDiscardMessage,
    onDiscardChanges: handleClose,
    onClose: handleClose,
    onSubmit: handleSubmit,
    onReset: handleResetAll,
  };
}

export default useForm;
