export const PREDEFINED_CONSTRAINTS = [
  { name: 'Required skill for shift', type: 'HARD', isReward: false },
  { name: 'One shift per day', type: 'HARD', isReward: false },
  { name: 'Conflict with other shifts', type: 'HARD', isReward: false },
  { name: 'Conflict with leave requests', type: 'HARD', isReward: false },
  { name: 'Maximum daily working time', type: 'HARD', isReward: false },
  { name: 'Maximum weekly working time', type: 'HARD', isReward: false },
  { name: 'Minimum weekly working time', type: 'SOFT', isReward: false },
  { name: 'Desired shift for staff', type: 'SOFT', isReward: true },
  { name: 'Balance staff shift assignment', type: 'SOFT', isReward: false },
];

export const DAY_NAMES_VI = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

export const LEAVE_TYPE_LABELS: Record<string, string> = {
  ANNUAL: 'Phép năm',
  SICK: 'Ốm đau',
  UNPAID: 'Nghỉ không lương',
  OTHER: 'Khác',
};

export const APPROVE_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

export const SWAP_STATUS_LABELS: Record<string, string> = {
  OPEN: 'Chờ nhận ca (OPEN)',
  ACCEPTED: 'Chờ duyệt (ACCEPTED)',
  APPROVED: 'Đã duyệt (APPROVED)',
  REJECTED: 'Từ chối (REJECTED)',
  CANCELLED: 'Đã hủy (CANCELLED)',
  EXPIRED: 'Quá hạn (EXPIRED)',
};

export const SHIFT_SWAP_STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Chờ nhận ca (OPEN)' },
  { value: 'ACCEPTED', label: 'Chờ duyệt (ACCEPTED)' },
  { value: 'APPROVED', label: 'Đã duyệt (APPROVED)' },
  { value: 'REJECTED', label: 'Từ chối (REJECTED)' },
  { value: 'CANCELLED', label: 'Đã hủy (CANCELLED)' },
  { value: 'EXPIRED', label: 'Quá hạn (EXPIRED)' },
];
