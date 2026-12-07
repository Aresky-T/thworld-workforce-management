import i18n from '@/config/i18n';
import { formatDateV2, toDayStart } from './dateHelper';

export type ValidateRule =
    | 'REQUIRED'
    | 'NOT_EMPTY'
    | 'MIN' | 'MAX'
    | 'MIN_LENGTH' | 'MAX_LENGTH'
    | 'PATTERN' | 'EMAIL' | 'PHONE'
    | 'DIGITS' | 'NUMBER'
    | 'EQUAL_TO' | 'GREATER_THAN' | 'LESS_THAN'
    | 'BEFORE' | 'AFTER'
    | 'MIN_DATE' | 'MAX_DATE'
    | 'CUSTOM';

export const EMAIL_PATTERN = /^[\w.-]+@([\w-]+\.)+[\w-]{2,}$/;
export const PHONE_PATTERN = /^(\+?\d{1,3}[- ]?)?\d{9,15}$/;
export const DIGITS_PATTERN = /^\d+$/;
export const CODE_PATTERN = /^[A-Z0-9_]{2,50}$/;
export const URL_SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;

export type MessageType = (field: string, ruleValue?: any) => string;
export type CustomValidator<T = Record<string, any>> = (
    fieldValue: any,
    formData: T
) => boolean;
export type RuleFunction<T = Record<string, any>> = (
    fieldValue: any,
    targetValue: any,
    formData: T
) => boolean;

export interface FieldRuleItem<T = Record<string, any>> {
    rule: ValidateRule;
    /** Giá trị cụ thể (literal value) dùng để so sánh trực tiếp */
    value?: any;
    /** Tên trường khác trong formData dùng để đối chiếu chéo (cross-field comparison) */
    refField?: keyof T;
    /** Thông báo lỗi tùy chỉnh (ghi đè thông báo mặc định của i18n) */
    message?: string;
    /** Hàm kiểm tra tùy chỉnh khi rule === 'CUSTOM' */
    validator?: CustomValidator<T>;
}

export interface FieldValidationConfig<T = Record<string, any>> {
    label?: string;
    rules: FieldRuleItem<T>[];
    /** Ẩn trường (nếu true sẽ bỏ qua validate cho trường này) */
    hidden?: boolean | ((values: T) => boolean);
    /** Vô hiệu hóa trường (mặc định nếu true sẽ bỏ qua validate trừ khi validateWhenDisabled = true) */
    disabled?: boolean | ((values: T) => boolean);
    /** Có tiếp tục validate khi trường đang disabled hay không (mặc định: false) */
    validateWhenDisabled?: boolean;
}

export type ValidationSchema<T extends Record<string, any>> = Partial<
    Record<keyof T, FieldValidationConfig<T> | FieldRuleItem<T>[]>
>;

export interface ValidateResult<T extends Record<string, any>> {
    isValid: boolean;
    /** Map lỗi (giữ tương thích ngược với code cũ) */
    errors: Map<keyof T, string>;
    /** Object lỗi dạng key-value tiện binding trực tiếp vào React state / JSX */
    errorRecord: Partial<Record<keyof T, string>>;
    /** Thông báo lỗi đầu tiên (tiện dùng với toast.error) */
    firstError: string | null;
}

export interface ValidateUtilsReturnType<T extends Record<string, any>> {
    validate: () => ValidateResult<T>;
    validateField: (fieldName: keyof T) => string | null;
    /** Thêm rule so sánh với một giá trị cụ thể (literal value) */
    addFieldRule: (
        fieldName: keyof T,
        ruleName: ValidateRule,
        ruleValue?: any,
        message?: string
    ) => ValidateUtilsReturnType<T>;
    /** Thêm rule đối chiếu với một trường khác trong formData (cross-field) */
    addFieldRefRule: (
        fieldName: keyof T,
        ruleName: ValidateRule,
        refField: keyof T,
        message?: string
    ) => ValidateUtilsReturnType<T>;
    setFieldLabel: (fieldName: keyof T, label: string) => ValidateUtilsReturnType<T>;
}

function isEmptyValue(value: unknown): boolean {
    if (value === null || value === undefined) return true;
    if (typeof value === 'string') return value.trim() === '';
    if (Array.isArray(value)) return value.length === 0;
    return false;
}

function toTimestamp(value: unknown): number {
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'number') return value;
    if (typeof value === 'string' && value.trim() !== '') {
        return new Date(value).getTime();
    }
    return Number.NaN;
}

const defaultMessages: Record<ValidateRule, MessageType> = {
    REQUIRED: (field) =>
        i18n.t('common.validation.required', { field, defaultValue: `${field} là bắt buộc` }),
    NOT_EMPTY: (field) =>
        i18n.t('common.validation.notEmpty', { field, defaultValue: `${field} không được để trống` }),
    MIN: (field, value) =>
        i18n.t('common.validation.min', {
            field,
            value,
            defaultValue: `${field} phải lớn hơn hoặc bằng ${value}`,
        }),
    MAX: (field, value) =>
        i18n.t('common.validation.max', {
            field,
            value,
            defaultValue: `${field} phải nhỏ hơn hoặc bằng ${value}`,
        }),
    MIN_LENGTH: (field, value) =>
        i18n.t('common.validation.minLength', {
            field,
            value,
            defaultValue: `${field} phải có ít nhất ${value} ký tự`,
        }),
    MAX_LENGTH: (field, value) =>
        i18n.t('common.validation.maxLength', {
            field,
            value,
            defaultValue: `${field} chỉ được chứa tối đa ${value} ký tự`,
        }),
    PATTERN: (field) =>
        i18n.t('common.validation.pattern', { field, defaultValue: `${field} không đúng định dạng` }),
    DIGITS: (field) =>
        i18n.t('common.validation.digits', { field, defaultValue: `${field} chỉ được chứa chữ số` }),
    NUMBER: (field) =>
        i18n.t('common.validation.number', {
            field,
            defaultValue: `${field} phải là một số hợp lệ`,
        }),
    EMAIL: (field) =>
        i18n.t('common.validation.email', {
            field,
            defaultValue: `${field} không đúng định dạng email`,
        }),
    PHONE: (field) =>
        i18n.t('common.validation.phone', {
            field,
            defaultValue: `${field} không đúng định dạng số điện thoại`,
        }),
    EQUAL_TO: (field, value) =>
        i18n.t('common.validation.equalTo', {
            field,
            value,
            defaultValue: `${field} không khớp với ${value}`,
        }),
    GREATER_THAN: (field, value) =>
        i18n.t('common.validation.greaterThan', {
            field,
            value,
            defaultValue: `${field} phải lớn hơn ${value}`,
        }),
    LESS_THAN: (field, value) =>
        i18n.t('common.validation.lessThan', {
            field,
            value,
            defaultValue: `${field} phải nhỏ hơn ${value}`,
        }),
    BEFORE: (field, value) =>
        i18n.t('common.validation.before', {
            field,
            value,
            defaultValue: `${field} phải trước ${value}`,
        }),
    AFTER: (field, value) =>
        i18n.t('common.validation.after', {
            field,
            value,
            defaultValue: `${field} phải sau ${value}`,
        }),
    MIN_DATE: (field, value) =>
        i18n.t('common.validation.minDate', {
            field,
            value: formatDateV2(value),
            defaultValue: `${field} phải từ ngày ${formatDateV2(value)} trở đi`,
        }),
    MAX_DATE: (field, value) =>
        i18n.t('common.validation.maxDate', {
            field,
            value: formatDateV2(value),
            defaultValue: `${field} không được sau ngày ${formatDateV2(value)}`,
        }),
    CUSTOM: (field) =>
        i18n.t('common.validation.custom', { field, defaultValue: `${field} không hợp lệ` }),
};

const ruleMethods: Record<ValidateRule, RuleFunction<any>> = {
    REQUIRED: (fieldValue) => {
        if (!Array.isArray(fieldValue)) {
            return fieldValue !== null && fieldValue !== undefined && fieldValue !== '';
        }
        return fieldValue.length > 0;
    },
    NOT_EMPTY: (fieldValue) => !isEmptyValue(fieldValue),
    MIN: (fieldValue, targetValue) => {
        const target = Number(targetValue);
        const current = Number(fieldValue);
        return !Number.isNaN(current) && !Number.isNaN(target) && current >= target;
    },
    MAX: (fieldValue, targetValue) => {
        const target = Number(targetValue);
        const current = Number(fieldValue);
        return !Number.isNaN(current) && !Number.isNaN(target) && current <= target;
    },
    MIN_LENGTH: (fieldValue, targetValue) => {
        if (typeof fieldValue === 'string' || Array.isArray(fieldValue)) {
            return fieldValue.length >= Number(targetValue);
        }
        return String(fieldValue ?? '').length >= Number(targetValue);
    },
    MAX_LENGTH: (fieldValue, targetValue) => {
        if (typeof fieldValue === 'string' || Array.isArray(fieldValue)) {
            return fieldValue.length <= Number(targetValue);
        }
        return String(fieldValue ?? '').length <= Number(targetValue);
    },
    PATTERN: (fieldValue, targetValue) => {
        if (targetValue instanceof RegExp) {
            return targetValue.test(String(fieldValue));
        }
        if (typeof targetValue === 'string') {
            const patternStr = `${targetValue.startsWith('^') ? '' : '^'}${targetValue}${targetValue.endsWith('$') ? '' : '$'}`;
            return new RegExp(patternStr).test(String(fieldValue));
        }
        return false;
    },
    EMAIL: (fieldValue) => EMAIL_PATTERN.test(String(fieldValue).trim()),
    PHONE: (fieldValue) => PHONE_PATTERN.test(String(fieldValue).trim()),
    DIGITS: (fieldValue) => DIGITS_PATTERN.test(String(fieldValue).trim()),
    NUMBER: (fieldValue) => {
        if (typeof fieldValue === 'number') return !Number.isNaN(fieldValue);
        const str = String(fieldValue ?? '').trim();
        return str !== '' && !Number.isNaN(Number(str));
    },
    EQUAL_TO: (fieldValue, targetValue) => fieldValue === targetValue,
    GREATER_THAN: (fieldValue, targetValue) => {
        const target = Number(targetValue);
        const current = Number(fieldValue);
        return !Number.isNaN(current) && !Number.isNaN(target) && current > target;
    },
    LESS_THAN: (fieldValue, targetValue) => {
        const target = Number(targetValue);
        const current = Number(fieldValue);
        return !Number.isNaN(current) && !Number.isNaN(target) && current < target;
    },
    BEFORE: (fieldValue, targetValue) => {
        if (!fieldValue || !targetValue) return true;
        const fieldTime = toTimestamp(fieldValue);
        const ruleTime = toTimestamp(targetValue);
        return !Number.isNaN(fieldTime) && !Number.isNaN(ruleTime) && fieldTime < ruleTime;
    },
    AFTER: (fieldValue, targetValue) => {
        if (!fieldValue || !targetValue) return true;
        const fieldTime = toTimestamp(fieldValue);
        const ruleTime = toTimestamp(targetValue);
        return !Number.isNaN(fieldTime) && !Number.isNaN(ruleTime) && fieldTime > ruleTime;
    },
    MIN_DATE: (fieldValue, targetValue) => {
        if (!fieldValue || !targetValue) return true;
        const fieldDate = toDayStart(fieldValue);
        const ruleDate = toDayStart(targetValue);
        return !Number.isNaN(fieldDate) && !Number.isNaN(ruleDate) && fieldDate >= ruleDate;
    },
    MAX_DATE: (fieldValue, targetValue) => {
        if (!fieldValue || !targetValue) return true;
        const fieldDate = toDayStart(fieldValue);
        const ruleDate = toDayStart(targetValue);
        return !Number.isNaN(fieldDate) && !Number.isNaN(ruleDate) && fieldDate <= ruleDate;
    },
    CUSTOM: (fieldValue, targetValue, formData) => {
        if (typeof targetValue === 'function') {
            return Boolean((targetValue as CustomValidator)(fieldValue, formData));
        }
        return true;
    },
};

export function ValidateUtils<T extends Record<string, any> = Record<string, any>>(
    formData: T,
    schema?: ValidationSchema<T>
): ValidateUtilsReturnType<T> {
    const fieldRulesMap = new Map<keyof T, FieldRuleItem<T>[]>();
    const fieldLabelsMap = new Map<keyof T, string>();
    const fieldMetaMap = new Map<
        keyof T,
        Pick<FieldValidationConfig<T>, 'hidden' | 'disabled' | 'validateWhenDisabled'>
    >();

    // Khởi tạo từ declarative schema nếu được truyền vào
    if (schema) {
        for (const key of Object.keys(schema) as Array<keyof T>) {
            const config = schema[key];
            if (!config) continue;

            if (Array.isArray(config)) {
                fieldRulesMap.set(key, [...config]);
            } else {
                if (config.label) {
                    fieldLabelsMap.set(key, config.label);
                }
                fieldMetaMap.set(key, {
                    hidden: config.hidden,
                    disabled: config.disabled,
                    validateWhenDisabled: config.validateWhenDisabled,
                });
                fieldRulesMap.set(key, [...config.rules]);
            }
        }
    }

    function setFieldLabel(fieldName: keyof T, label: string): ValidateUtilsReturnType<T> {
        fieldLabelsMap.set(fieldName, label);
        return api;
    }

    function addFieldRule(
        fieldName: keyof T,
        ruleName: ValidateRule,
        ruleValue?: any,
        message?: string
    ): ValidateUtilsReturnType<T> {
        const existingFieldRules: FieldRuleItem<T>[] = fieldRulesMap.get(fieldName) ?? [];
        existingFieldRules.push({
            rule: ruleName,
            value: ruleValue,
            message,
            validator: ruleName === 'CUSTOM' && typeof ruleValue === 'function' ? ruleValue : undefined,
        });
        fieldRulesMap.set(fieldName, existingFieldRules);
        return api;
    }

    function addFieldRefRule(
        fieldName: keyof T,
        ruleName: ValidateRule,
        refField: keyof T,
        message?: string
    ): ValidateUtilsReturnType<T> {
        const existingFieldRules: FieldRuleItem<T>[] = fieldRulesMap.get(fieldName) ?? [];
        existingFieldRules.push({
            rule: ruleName,
            refField,
            message,
        });
        fieldRulesMap.set(fieldName, existingFieldRules);
        return api;
    }

    function validateField(fieldName: keyof T): string | null {
        const meta = fieldMetaMap.get(fieldName);
        if (meta) {
            const isHidden =
                typeof meta.hidden === 'function' ? meta.hidden(formData) : Boolean(meta.hidden);
            if (isHidden) return null;

            const isDisabled =
                typeof meta.disabled === 'function'
                    ? meta.disabled(formData)
                    : Boolean(meta.disabled);
            if (isDisabled && !meta.validateWhenDisabled) return null;
        }

        const rules = fieldRulesMap.get(fieldName);
        if (!rules || rules.length === 0) return null;

        const fieldValue = formData[fieldName];
        const displayLabel = fieldLabelsMap.get(fieldName) || String(fieldName);

        for (const item of rules) {
            const { rule: ruleName, value: ruleValue, refField, message, validator } = item;

            // Bỏ qua các trường không bắt buộc nếu đang để trống (trừ REQUIRED, NOT_EMPTY, CUSTOM)
            if (
                ruleName !== 'REQUIRED' &&
                ruleName !== 'NOT_EMPTY' &&
                ruleName !== 'CUSTOM' &&
                isEmptyValue(fieldValue)
            ) {
                continue;
            }

            const isRefComparison = refField !== undefined;
            const targetValue =
                ruleName === 'CUSTOM'
                    ? (validator ?? ruleValue)
                    : isRefComparison
                        ? formData[refField]
                        : ruleValue;

            const isRuleValid = ruleMethods[ruleName](fieldValue, targetValue, formData);

            if (!isRuleValid) {
                if (message) return message;

                const targetDisplay = isRefComparison
                    ? fieldLabelsMap.get(refField) || String(refField)
                    : ruleValue;

                return defaultMessages[ruleName](displayLabel, targetDisplay);
            }
        }

        return null;
    }

    function validate(): ValidateResult<T> {
        const errors = new Map<keyof T, string>();
        const errorRecord: Partial<Record<keyof T, string>> = {};
        let firstError: string | null = null;

        for (const fieldName of fieldRulesMap.keys()) {
            const errorMsg = validateField(fieldName);
            if (errorMsg) {
                errors.set(fieldName, errorMsg);
                errorRecord[fieldName] = errorMsg;
                if (!firstError) {
                    firstError = errorMsg;
                }
            }
        }

        return {
            isValid: errors.size === 0,
            errors,
            errorRecord,
            firstError,
        };
    }

    const api: ValidateUtilsReturnType<T> = {
        validate,
        validateField,
        addFieldRule,
        addFieldRefRule,
        setFieldLabel,
    };

    return api;
}

export default ValidateUtils;
