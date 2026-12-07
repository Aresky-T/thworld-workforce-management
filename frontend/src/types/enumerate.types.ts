// ==========================================
// 1. ENUMS (Safe representation for erasableSyntaxOnly)
// ==========================================

export const ActiveStatus = {
    ACTIVE: 'A',
    DEACTIVE: 'D',
} as const;
export type ActiveStatus = typeof ActiveStatus[keyof typeof ActiveStatus];

export const ApproveStatus = {
    APPROVED: 'A',
    WAITFORAPPROVE: 'N',
    REJECTED: 'R',
    BACK: 'B',
    DECLINED: 'D',
    DRAFT: 'S',
    CANCEL: 'C',
    PROCESSING: 'PR',
    FAIL: 'F',
} as const;
export type ApproveStatus = typeof ApproveStatus[keyof typeof ApproveStatus];

export const DayType = {
    WEEKDAY: 'WEEKDAY',
    WEEKEND: 'WEEKEND',
    HOLIDAY: 'HOLIDAY',
    SPECIFIC_DATE: 'SPECIFIC_DATE',
} as const;
export type DayType = typeof DayType[keyof typeof DayType];

export const LeaveKind = {
    DAILY: 'DAILY',
    SHIFT: 'SHIFT',
} as const;
export type LeaveKind = typeof LeaveKind[keyof typeof LeaveKind];

export const LeaveType = {
    SHIFT_LEAVE: 'SHIFT_LEAVE',
    ANNUAL_LEAVE: 'ANNUAL_LEAVE',
    SICK_LEAVE: 'SICK_LEAVE',
    PERSONAL: 'PERSONAL',
    UNPAID: 'UNPAID',
    MATERNITY: 'MATERNITY',
} as const;
export type LeaveType = typeof LeaveType[keyof typeof LeaveType];

export const RequirementType = {
    BY_POSITION: 'BY_POSITION',
    BY_SKILLS: 'BY_SKILLS',
} as const;
export type RequirementType = typeof RequirementType[keyof typeof RequirementType];

export const ScheduleStatus = {
    GENERATING: 'GENERATING',
    FAILED: 'FAILED',
    COMPLETED: 'COMPLETED',
    PUBLISHED: 'PUBLISHED',
    ARCHIVED: 'ARCHIVED',
} as const;
export type ScheduleStatus = typeof ScheduleStatus[keyof typeof ScheduleStatus];

export const ShiftSwapStatus = {
    OPEN: 'OPEN',
    ACCEPTED: 'ACCEPTED',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED',
    EXPIRED: 'EXPIRED',
} as const;
export type ShiftSwapStatus = typeof ShiftSwapStatus[keyof typeof ShiftSwapStatus];

export const ShiftSwapType = {
    SWAP: 'SWAP',
    GIVE: 'GIVE',
} as const;
export type ShiftSwapType = typeof ShiftSwapType[keyof typeof ShiftSwapType];

export const TrafficLevel = {
    LOW: 'LOW',
    MEDIUM: 'MEDIUM',
    HIGH: 'HIGH',
    PEAK: 'PEAK',
} as const;
export type TrafficLevel = typeof TrafficLevel[keyof typeof TrafficLevel];

export const TrafficSource = {
    MANUAL: 'MANUAL',
    HISTORICAL_DATA: 'HISTORICAL_DATA',
    TICKETING_SYSTEM: 'TICKETING_SYSTEM',
} as const;
export type TrafficSource = typeof TrafficSource[keyof typeof TrafficSource];

export const SolverStatus = {
    SOLVING_SCHEDULED: 'SOLVING_SCHEDULED',
    SOLVING_ACTIVE: 'SOLVING_ACTIVE',
    NOT_SOLVING: 'NOT_SOLVING',
} as const;
export type SolverStatus = typeof SolverStatus[keyof typeof SolverStatus];

// --- COMMON SERVICE ENUMS ---

export const BranchLevel = {
    HEADQUARTER: 'HQT',
    REGIONAL: 'REG',
    BRANCH: 'BRA',
    DEPARTMENT: 'DEP',
} as const;
export type BranchLevel = typeof BranchLevel[keyof typeof BranchLevel];

export const ContractStatus = {
    DRAFT: 'D',
    PENDING_SIGNATURE: 'P',
    ACTIVE: 'A',
    SUSPENDED: 'S',
    COMPLETED: 'C',
    TERMINATED_EARLY: 'T',
} as const;
export type ContractStatus = typeof ContractStatus[keyof typeof ContractStatus];

export const ContractType = {
    FULL_TIME: 'FULL_TIME',
    PART_TIME: 'PART_TIME',
    INTERN: 'INTERN',
    PROBATION: 'PROBATION',
    SEASONAL: 'SEASONAL',
} as const;
export type ContractType = typeof ContractType[keyof typeof ContractType];

export const Gender = {
    MALE: 'M',
    FEMALE: 'F',
    OTHER: 'O',
} as const;
export type Gender = typeof Gender[keyof typeof Gender];

export const LocationLevel = {
    COUNTRY: 'CTR',
    PROVINCE: 'PRO',
    CITY: 'CTY',
    DISTRICT: 'DIS',
    WARD: 'WAR',
    STREET: 'STR',
    BUILDING: 'HOU',
} as const;
export type LocationLevel = typeof LocationLevel[keyof typeof LocationLevel];

export const Proficiency = {
    BASIC: 'BASIC',
    INTERMEDIATE: 'INTERMEDIATE',
    ADVANCED: 'ADVANCED',
    EXPERT: 'EXPERT',
} as const;
export type Proficiency = typeof Proficiency[keyof typeof Proficiency];

export const ShiftType = {
    MORNING: 'MORNING',
    AFTERNOON: 'AFTERNOON',
    EVENING: 'EVENING',
    NIGHT: 'NIGHT',
    FLEXIBLE: 'FLEXIBLE',
    FULL_DAY: 'FULL_DAY',
    REGULAR: 'REGULAR',
    OVERTIME: 'OVERTIME',
    SPLIT: 'SPLIT',
} as const;
export type ShiftType = typeof ShiftType[keyof typeof ShiftType];

// --- AUTH SERVICE ENUMS ---

export const ApiMethod = {
    GET: 'GET',
    POST: 'POST',
    PUT: 'PUT',
    PATCH: 'PATCH',
    DELETE: 'DELETE',
    OPTIONS: 'OPTIONS',
} as const;
export type ApiMethod = typeof ApiMethod[keyof typeof ApiMethod];

export const ApiAccessLevel = {
    PUBLIC: 'P0',
    AUTHENTICATED: 'P1',
    BASED_ROLE: 'P2',
} as const;
export type ApiAccessLevel = typeof ApiAccessLevel[keyof typeof ApiAccessLevel];