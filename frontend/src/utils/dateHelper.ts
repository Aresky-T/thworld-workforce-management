import type { WeekNavigation } from "@/features/manager/types/schedule.types";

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

export function translateLeaveType(type: string): string {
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

export function getApproveStatusLabelAndClass(status: string) {
  status = (status || 'N').toUpperCase();
  const result = { text: 'Chờ phê duyệt', badgeClass: 'badge-warning' }

  switch (status) {
    case 'A':
    case 'APPROVED':
      result.text = 'Đã phê duyệt';
      result.badgeClass = 'badge-success';
      break;
    case 'N':
    case 'PENDING':
    case 'WAITFORAPPROVE':
      result.text = 'Chờ phê duyệt';
      result.badgeClass = 'badge-warning';
      break;
    case 'R':
    case 'REJECTED':
      result.text = 'Từ chối';
      result.badgeClass = 'badge-danger';
      break;
    case 'B':
    case 'BACK':
      result.text = 'Trả lại';
      result.badgeClass = 'badge-outline';
      break;
    case 'D':
    case 'DECLINED':
      result.text = 'Bị từ chối';
      result.badgeClass = 'badge-danger';
      break;
    case 'S':
    case 'DRAFT':
      result.text = 'Bản thảo';
      result.badgeClass = 'badge-secondary';
      break;
    case 'C':
    case 'CANCEL':
      result.text = 'Hủy';
      result.badgeClass = 'badge-danger';
      break;
    case 'PR':
    case 'PROCESSING':
      result.text = 'Đang xử lý';
      result.badgeClass = 'badge-primary';
      break;
    case 'F':
    case 'FAIL':
      result.text = 'Lỗi';
      result.badgeClass = 'badge-danger';
      break;
    default:
      result.text = status;
      result.badgeClass = 'badge-secondary';
      break;
  }

  return result;
}

export function translateLeaveKind(kind: string): string {
  kind = (kind || '').toUpperCase();
  if (kind === 'DAILY') {
    return 'Theo ngày';
  } else if (kind === 'SHIFT') {
    return 'Theo ca';
  }
  return kind;
}
