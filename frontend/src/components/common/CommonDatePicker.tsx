import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import DatePicker, { registerLocale } from 'react-datepicker';
import { format, isValid, parse } from 'date-fns';
import { enUS, vi } from 'date-fns/locale';
import { Calendar, Clock, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import 'react-datepicker/dist/react-datepicker.css';

registerLocale('vi', vi);
registerLocale('en', enUS);

export interface CommonDatePickerProps {
  /** `id` gắn vào thẻ `<input>`; dùng để liên kết với `<label htmlFor>`. */
  id?: string;
  /** `name` gắn vào thẻ `<input>`; hữu ích khi dùng trong form hoặc thư viện quản lý form. */
  name?: string;
  /**
   * Giá trị hiện tại dưới dạng chuỗi chuẩn hóa (không phải `Date`):
   * - `mode='date'`: `'YYYY-MM-DD'` (chỉ 10 ký tự đầu được đọc, nên chuỗi ISO đầy đủ cũng được chấp nhận
   *   mà không bị lệch múi giờ).
   * - `mode='time'`: `'HH:mm'` (chỉ 5 ký tự đầu được đọc).
   *
   * `null`, `undefined`, chuỗi rỗng hoặc chuỗi không hợp lệ đều được coi là chưa chọn giá trị.
   */
  value: string | undefined | null;
  /**
   * Chế độ hiển thị và định dạng giá trị:
   * - `'date'` (mặc định): chọn ngày, có dropdown tháng/năm và nút "Hôm nay".
   * - `'time'`: chỉ chọn giờ, hiển thị danh sách giờ theo bước `step`.
   */
  mode?: 'date' | 'time';
  /**
   * Văn bản gợi ý khi chưa có giá trị. Nếu bỏ trống, component tự dùng placeholder
   * theo `mode` và ngôn ngữ hiện tại (vd: `dd/mm/yyyy`, `mm/dd/yyyy`, `hh:mm`).
   */
  placeholder?: string;
  /** Vô hiệu hóa hoàn toàn: không tương tác được, không mở popup, không hiện nút xóa. */
  disabled?: boolean;
  /**
   * Chỉ đọc: vẫn hiển thị giá trị nhưng không cho chọn hoặc xóa.
   * Khác `disabled` ở chỗ trường vẫn có thể được focus và giữ kiểu hiển thị riêng (`readonly-input`).
   */
  readOnly?: boolean;
  /** Đánh dấu trường bắt buộc, truyền xuống thuộc tính `required` của `<input>` để trình duyệt/form validation nhận biết. */
  required?: boolean;
  /**
   * Hiện nút "X" để xóa giá trị (gọi `onChange('')`).
   * Nút chỉ xuất hiện khi trường đang có giá trị và không `disabled`/`readOnly`.
   */
  clearable?: boolean;
  /**
   * Ngày nhỏ nhất được phép chọn, định dạng `'YYYY-MM-DD'`.
   * Chỉ có tác dụng khi `mode='date'` và giá trị là `string`; bị bỏ qua ở `mode='time'`.
   */
  min?: string | number;
  /**
   * Ngày lớn nhất được phép chọn, định dạng `'YYYY-MM-DD'`.
   * Chỉ có tác dụng khi `mode='date'` và giá trị là `string`; bị bỏ qua ở `mode='time'`.
   */
  max?: string | number;
  /**
   * Bước nhảy của danh sách giờ, chỉ dùng khi `mode='time'`.
   * Nếu `>= 60` được hiểu là **giây** và quy đổi sang phút (vd: `900` → 15 phút);
   * nếu `< 60` được hiểu là **phút** (vd: `30` → 30 phút). Giá trị không hợp lệ sẽ dùng mặc định 15 phút.
   */
  step?: string | number;
  /**
   * Trạng thái dữ liệu không hợp lệ: thêm class `is-invalid` để hiển thị viền/kiểu lỗi
   * và đặt `aria-invalid` cho trình đọc màn hình. Component không tự kiểm tra, việc xác thực do nơi gọi đảm nhiệm.
   */
  isInvalid?: boolean;
  /** `id` của phần tử mô tả/thông báo lỗi liên quan, truyền vào `aria-describedby` của input để hỗ trợ trợ năng (accessibility). */
  ariaDescribedBy?: string;
  /** Class CSS bổ sung cho thẻ bao ngoài `.common-datepicker-wrapper` (không phải cho thẻ `<input>`). */
  className?: string;
  /**
   * Được gọi khi người dùng chọn hoặc xóa giá trị, trả về chuỗi đã chuẩn hóa
   * (`'YYYY-MM-DD'` hoặc `'HH:mm'`), hoặc chuỗi rỗng `''` khi giá trị bị xóa/không hợp lệ.
   */
  onChange: (value: string) => void;
  /** Được gọi khi ô nhập mất focus; thường dùng để đánh dấu trường đã được chạm vào (touched) trong form. */
  onBlur?: () => void;
}

function parseDateValue(raw: string | undefined | null, mode: 'date' | 'time'): Date | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (mode === 'time') {
    const timePart = trimmed.slice(0, 5);
    const parsedTime = parse(timePart, 'HH:mm', new Date());
    return isValid(parsedTime) ? parsedTime : null;
  }

  // Lấy 10 ký tự đầu tiên chuẩn YYYY-MM-DD để tránh lệch múi giờ UTC
  const datePart = trimmed.slice(0, 10);
  const parsedDate = parse(datePart, 'yyyy-MM-dd', new Date());
  if (isValid(parsedDate)) return parsedDate;

  const fallback = new Date(trimmed);
  return isValid(fallback) ? fallback : null;
}

const PortalPopperContainer: React.FC<React.PropsWithChildren> = ({ children }) => {
  if (typeof document === 'undefined') return <>{children}</>;
  return createPortal(children, document.body);
};

export const CommonDatePicker: React.FC<CommonDatePickerProps> = ({
  id,
  name,
  value,
  mode = 'date',
  placeholder,
  disabled = false,
  readOnly = false,
  required = false,
  clearable = false,
  min,
  max,
  step,
  isInvalid = false,
  ariaDescribedBy,
  className = '',
  onChange,
  onBlur,
}) => {
  const { t, i18n } = useTranslation();

  const isVi = (i18n.resolvedLanguage || i18n.language || 'vi').toLowerCase().startsWith('vi');
  const localeKey = isVi ? 'vi' : 'en';

  const selectedDate = useMemo(() => parseDateValue(value, mode), [value, mode]);

  const minDate = useMemo(
    () =>
      mode === 'date' && typeof min === 'string'
        ? (parseDateValue(min, 'date') ?? undefined)
        : undefined,
    [min, mode]
  );

  const maxDate = useMemo(
    () =>
      mode === 'date' && typeof max === 'string'
        ? (parseDateValue(max, 'date') ?? undefined)
        : undefined,
    [max, mode]
  );

  const timeIntervals = useMemo(() => {
    if (mode !== 'time' || !step) return 15;
    const num = Number(step);
    if (!Number.isFinite(num) || num <= 0) return 15;
    // Nếu truyền step theo giây (VD: 900 = 15 phút) thì đổi sang phút
    return num >= 60 ? Math.max(1, Math.round(num / 60)) : Math.max(1, num);
  }, [mode, step]);

  const displayFormat = mode === 'time' ? 'HH:mm' : isVi ? 'dd/MM/yyyy' : 'MM/dd/yyyy';
  const resolvedPlaceholder =
    placeholder ||
    (mode === 'time'
      ? t('common.date.timePlaceholder', 'hh:mm')
      : t('common.date.placeholder', isVi ? 'dd/mm/yyyy' : 'mm/dd/yyyy'));

  const isInteractive = !disabled && !readOnly;
  const hasValue = Boolean(value && String(value).trim().length > 0);
  const canClear = clearable && isInteractive && hasValue;

  const handleDateChange = (date: Date | null) => {
    if (!date || !isValid(date)) {
      onChange('');
      return;
    }
    const formatted = mode === 'time' ? format(date, 'HH:mm') : format(date, 'yyyy-MM-dd');
    onChange(formatted);
  };

  return (
    <div className={`common-datepicker-wrapper ${canClear ? 'has-clear' : ''} ${className}`.trim()}>
      <DatePicker
        id={id}
        name={name}
        selected={selectedDate}
        onChange={handleDateChange}
        onBlur={onBlur}
        locale={localeKey}
        dateFormat={displayFormat}
        placeholderText={resolvedPlaceholder}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        minDate={minDate}
        maxDate={maxDate}
        showTimeSelect={mode === 'time'}
        showTimeSelectOnly={mode === 'time'}
        timeIntervals={timeIntervals}
        timeFormat="HH:mm"
        timeCaption={isVi ? 'Giờ' : 'Time'}
        showMonthDropdown={mode === 'date'}
        showYearDropdown={mode === 'date'}
        dropdownMode="select"
        todayButton={
          mode === 'date' ? t('common.date.today', isVi ? 'Hôm nay' : 'Today') : undefined
        }
        autoComplete="off"
        popperPlacement="bottom-start"
        popperProps={{ strategy: 'fixed' }}
        popperContainer={PortalPopperContainer}
        ariaInvalid={isInvalid ? 'true' : undefined}
        ariaDescribedBy={ariaDescribedBy}
        className={[
          'form-control',
          'common-datepicker-input',
          isInvalid ? 'is-invalid' : '',
          readOnly ? 'readonly-input cursor-not-allowed' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        calendarClassName="common-datepicker-calendar"
        popperClassName="common-datepicker-popper"
      />

      <span className="common-datepicker-icons">
        {canClear && (
          <button
            type="button"
            className="common-datepicker-clear-btn"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onChange('');
            }}
            title={t('common.action.clear', isVi ? 'Xóa' : 'Clear')}
            tabIndex={-1}
          >
            <X size={13} />
          </button>
        )}
        <span className="common-datepicker-icon-indicator" aria-hidden="true">
          {mode === 'time' ? <Clock size={15} /> : <Calendar size={15} />}
        </span>
      </span>
    </div>
  );
};

export default CommonDatePicker;
