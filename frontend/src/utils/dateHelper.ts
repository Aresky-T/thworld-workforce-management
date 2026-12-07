import type { WeekNavigation } from "@/features/manager/types/schedule.types";
import i18n from "@/config/i18n";

type DatePattern = { regex: RegExp; order: readonly ['y' | 'm' | 'd', 'y' | 'm' | 'd', 'y' | 'm' | 'd'] };

const DATE_PATTERN_1 = /^(\d{4})-(\d{2})-(\d{2})$/; // 'yyyy-MM-dd'
const DATE_PATTERN_2 = /^(\d{2})-(\d{2})-(\d{4})$/; // 'dd-MM-yyyy'
const DATE_PATTERN_3 = /^(\d{4})\/(\d{2})\/(\d{2})$/; // 'yyyy/MM/dd'
const DATE_PATTERN_4 = /^(\d{2})\/(\d{2})\/(\d{4})$/; // 'dd/MM/yyyy'


const DATE_PATTERNS: readonly DatePattern[] = [
  { regex: DATE_PATTERN_1, order: ['y', 'm', 'd'] }, // yyyy-MM-dd
  { regex: DATE_PATTERN_3, order: ['y', 'm', 'd'] }, // yyyy/MM/dd
  { regex: DATE_PATTERN_2, order: ['d', 'm', 'y'] }, // dd-MM-yyyy
  { regex: DATE_PATTERN_4, order: ['d', 'm', 'y'] }, // dd/MM/yyyy
];

const parseStringToDate = (str: string): Date | undefined => {
  for (const { regex, order } of DATE_PATTERNS) {
    const match = regex.exec(str);
    if (!match) continue;

    const parts = { y: 0, m: 0, d: 0 };
    order.forEach((key, i) => {
      parts[key] = Number(match[i + 1]);
    });

    const date = new Date(parts.y, parts.m - 1, parts.d);
    date.setFullYear(parts.y); // tránh năm 0-99 bị hiểu là 1900+

    const valid =
      date.getFullYear() === parts.y &&
      date.getMonth() === parts.m - 1 &&
      date.getDate() === parts.d;

    return valid ? date : undefined;
  }
  return undefined; // không khớp pattern nào
}

const formatParts = (d: Date, isEnLang: boolean): string => {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear()).padStart(4, '0');
  return isEnLang ? `${mm}/${dd}/${yyyy}` : `${dd}/${mm}/${yyyy}`;
};

/**
 * Trả về timestamp (ms) của `00:00:00` giờ local của ngày chứa `value`.
 * Trả về NaN nếu giá trị không hợp lệ.
 */
export const toDayStart = (value: unknown): number => {
  if (value === null || value === undefined || value === '') return NaN;

  let date: Date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'number') {
    date = new Date(value);
  } else if (typeof value === 'string') {
    const str = value.trim();
    const local = parseStringToDate(str);
    if (local !== undefined) return local.getTime();
    date = new Date(str);
  } else {
    return NaN;
  }

  if (Number.isNaN(date.getTime())) return NaN;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
};

export function formatDateTimeVi(dateTimeStr: string): string {
  if (!dateTimeStr) return '-';
  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateTimeStr));
}

export function formatDateTime(dateTimeStr: string): string {
  if (!dateTimeStr) return '-';
  const locale = i18n.language === 'vi' ? 'vi-VN' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateTimeStr));
}

export function formatTime(timeStr: Date | string): string {
  if (!timeStr) return '-';
  const locale = i18n.language === 'vi' ? 'vi-VN' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(typeof timeStr === "string" ? new Date(timeStr) : timeStr);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    if (i18n.language === 'en') {
      return `${parts[1]}/${parts[2]}/${parts[0]}`;
    }
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

export function formatDateV2(value: string | Date | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '-';

  const dayStart = toDayStart(value);
  if (Number.isNaN(dayStart)) {
    return typeof value === 'string' ? value : '-';
  }

  const isEnglish = i18n.language?.toLowerCase().startsWith('en') ?? false;
  return formatParts(new Date(dayStart), isEnglish);
}

export function formatYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateVi(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

export const getWeekRange = (monday: Date) => {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { startStr: formatYMD(monday), endStr: formatYMD(sunday) };
};

export const getMonthGridRange = (anchorDate: Date) => {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();

  const firstDay = new Date(year, month, 1);
  const dayOfFirst = firstDay.getDay();
  const leadDays = dayOfFirst === 0 ? 6 : dayOfFirst - 1;
  const gridStart = new Date(firstDay);
  gridStart.setDate(firstDay.getDate() - leadDays);

  const lastDay = new Date(year, month + 1, 0);
  const dayOfLast = lastDay.getDay();
  const trailDays = dayOfLast === 0 ? 0 : 7 - dayOfLast;
  const gridEnd = new Date(lastDay);
  gridEnd.setDate(lastDay.getDate() + trailDays);

  return { gridStart, gridEnd, gridStartStr: formatYMD(gridStart), gridEndStr: formatYMD(gridEnd) };
};

export function getActualCurrentWeekRange() {
  const today = new Date();
  const currentMonday = new Date(today);
  const day = today.getDay();
  const diff = today.getDate() - day + (day === 0 ? -6 : 1);
  currentMonday.setDate(diff);

  const startStr = formatYMD(currentMonday);
  const end = new Date(currentMonday);
  end.setDate(currentMonday.getDate() + 6);
  const endStr = formatYMD(end);
  return { start: currentMonday, end, startStr, endStr };
}

export function getActualCurrentMonthRange() {
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { start: monthStart, end: monthEnd, startStr: formatYMD(monthStart), endStr: formatYMD(monthEnd) };
}

export function isCurrentMonth(startDate: Date, endDate: Date): boolean {
  const { startStr, endStr } = getActualCurrentMonthRange();
  return formatYMD(startDate) === startStr && formatYMD(endDate) === endStr;
}

export function isCurrentWeek(startDate: Date, endDate: Date): boolean {
  const { startStr, endStr } = getActualCurrentWeekRange();
  return formatYMD(startDate) === startStr && formatYMD(endDate) === endStr;
}

export function isCurrentDate(date: Date): boolean {
  return formatYMD(date) === formatYMD(new Date());
}

export function isDayOfWeek(date: Date, week: WeekNavigation): boolean {
  return week.daysOfWeek.some(d => formatYMD(d) === formatYMD(date));
}

export function translateLeaveType(type?: string | null): string {
  type = (type || '').toUpperCase();
  const key = `common.leaveTypes.${type}`;
  // Fallback to old map if not exists or if type is not standard
  if (i18n.exists(key)) {
    return i18n.t(key);
  }
  const map: Record<string, string> = {
    'SHIFT_LEAVE': 'Nghỉ ca',
    'ANNUAL_LEAVE': 'Phép năm',
    'SICK_LEAVE': 'Nghỉ ốm',
    'PERSONAL': 'Việc riêng',
    'UNPAID': 'Không lương',
    'MATERNITY': 'Thai sản'
  };
  return map[type] || type;
}

export function getApproveStatusLabelAndClass(status?: string) {
  status = (status || 'N').toUpperCase();
  const result = { text: '', badgeClass: 'badge-warning' };

  switch (status) {
    case 'A':
    case 'APPROVED':
      result.text = i18n.t('common.approveStatus.APPROVED');
      result.badgeClass = 'badge-success';
      break;
    case 'N':
    case 'PENDING':
    case 'WAITFORAPPROVE':
      result.text = i18n.t('common.approveStatus.PENDING');
      result.badgeClass = 'badge-warning';
      break;
    case 'R':
    case 'REJECTED':
      result.text = i18n.t('common.approveStatus.REJECTED');
      result.badgeClass = 'badge-danger';
      break;
    case 'B':
    case 'BACK':
      result.text = i18n.t('common.approveStatus.BACK');
      result.badgeClass = 'badge-outline';
      break;
    case 'D':
    case 'DECLINED':
      result.text = i18n.t('common.approveStatus.DECLINED');
      result.badgeClass = 'badge-danger';
      break;
    case 'S':
    case 'DRAFT':
      result.text = i18n.t('common.approveStatus.DRAFT');
      result.badgeClass = 'badge-secondary';
      break;
    case 'C':
    case 'CANCEL':
      result.text = i18n.t('common.approveStatus.CANCEL');
      result.badgeClass = 'badge-danger';
      break;
    case 'PR':
    case 'PROCESSING':
      result.text = i18n.t('common.approveStatus.PROCESSING');
      result.badgeClass = 'badge-primary';
      break;
    case 'F':
    case 'FAIL':
      result.text = i18n.t('common.approveStatus.FAIL');
      result.badgeClass = 'badge-danger';
      break;
    default:
      result.text = status;
      result.badgeClass = 'badge-secondary';
      break;
  }

  // Fallback if i18n returns key itself (empty or not translated)
  if (!result.text || result.text === `common.approveStatus.${status}`) {
    if (status === 'A' || status === 'APPROVED') result.text = 'Đã phê duyệt';
    else if (status === 'R' || status === 'REJECTED') result.text = 'Từ chối';
    else result.text = 'Chờ phê duyệt';
  }

  return result;
}

export function translateLeaveKind(kind?: string | null): string {
  kind = (kind || '').toUpperCase();
  const key = `common.leaveKinds.${kind}`;
  if (i18n.exists(key)) {
    return i18n.t(key);
  }
  if (kind === 'DAILY') {
    return 'Theo ngày';
  } else if (kind === 'SHIFT') {
    return 'Theo ca';
  }
  return kind;
}
