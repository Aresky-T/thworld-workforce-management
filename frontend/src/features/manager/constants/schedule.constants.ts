export const PREDEFINED_CONSTRAINTS = [
  // Hard constraints
  { name: 'Missing required skills', type: 'HARD', isReward: false },
  { name: 'Only one shift type per day', type: 'HARD', isReward: false },
  { name: 'Overlapping shift', type: 'HARD', isReward: false },
  { name: 'No assign unavailable staff', type: 'HARD', isReward: false },
  { name: 'Maximum weekly working time', type: 'HARD', isReward: false },
  { name: 'Only zone per shift', type: 'HARD', isReward: false },
  { name: 'No duplicate same zones for once shift assignments', type: 'HARD', isReward: false },
  { name: 'At least 11 hours between 2 shifts', type: 'HARD', isReward: false },
  
  // Medium constraints
  { name: 'Unassigned shift slot', type: 'MEDIUM', isReward: false },
  
  // Soft constraints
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
