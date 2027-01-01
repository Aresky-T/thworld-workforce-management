import type {
    ActiveStatus, ApproveStatus,
    DayType, LeaveKind, LeaveType,
    RequirementType, ScheduleStatus,
    ShiftSwapStatus, ShiftSwapType, SolverStatus
} from "./enumerate.types";
import type { AuditableEntity, Nullable } from './generic.type';

export interface ScoreAnalysis<ScoreType = string> {
    score: ScoreType;
    initialized?: boolean;
    constraints: ConstraintAnalysis<ScoreType>[];
}

export interface ConstraintAnalysis<ScoreType = string> {
    name: string;
    package?: string;
    weight: ScoreType;
    score: ScoreType;
    matchCount: number;
    matches: MatchAnalysis<ScoreType>[];
}

export interface MatchAnalysis<ScoreType = string> {
    score: ScoreType;
    justification?: SolverShiftAssignment[];
}

// ==========================================
// SOLVER DOMAINS
// ==========================================

export interface SolverPosition {
    id?: string;
    code?: string;
    name?: string;
}

export interface SolverContract {
    id?: string;
    contractType?: string;
    maxHoursPerWeek?: number;
    minHoursPerWeek?: number;
}

export interface SolverSkill {
    skillId?: string;
    skillName?: string;
    skillCode?: string;
}

export interface SolverSkillRequirement {
    skillId?: string;
    mandatory?: boolean;
}

export interface SolverShift {
    id?: string;
    code?: string;
    name?: string;
    startTime?: string; // LocalTime, format "HH:mm:ss"
    endTime?: string; // LocalTime, format "HH:mm:ss"
    breakMinutes?: number;
}

export interface SolverZone {
    id?: string;
    code?: string;
    name?: string;
    requiredSkills?: SolverSkill[];
}

export interface SolverUnavailableShift {
    staffId?: string;
    shiftId?: string;
    shift?: SolverShift;
    leaveKind?: LeaveKind;
    startDate?: string; // LocalDate format "YYYY-MM-DD"
    endDate?: string; // LocalDate format "YYYY-MM-DD"
    shiftDate?: string; // LocalDate format "YYYY-MM-DD"
    status?: ApproveStatus;
}

export interface SolverDesiredShift {
    staffId?: string;
    shiftId?: string;
    shift?: SolverShift;
    workDate?: string; // LocalDate format "YYYY-MM-DD"
    scheduleWeek?: string; // LocalDate format "YYYY-MM-DD"
    priority?: number;
    status?: ApproveStatus;
}

export interface SolverStaff {
    id?: string;
    code?: string;
    fullName?: string;
    position?: SolverPosition;
    contract?: SolverContract;
    skills?: SolverSkill[];
    unavailableShifts?: SolverUnavailableShift[];
    desiredShifts?: SolverDesiredShift[];
    positionId?: string;
    positionName?: string;
}

export interface SolverScheduleRequirement {
    id?: string;
    zoneId?: string;
    shiftId?: string;
    positionId?: string;
    dayType?: DayType;
    specificDate?: string; // LocalDate format "YYYY-MM-DD"
    minStaffCount?: number;
    priority?: number;
    type?: RequirementType;
    skillRequirements?: SolverSkillRequirement[];
}

export interface SolverShiftAssignment {
    id?: string;
    weekStart?: string; // LocalDate format "YYYY-MM-DD"
    workDate?: string; // LocalDate format "YYYY-MM-DD"
    shift?: SolverShift;
    zone?: SolverZone;
    requirement?: SolverScheduleRequirement;
    staff?: SolverStaff;
    shiftId?: string;
    staffId?: string;
    zoneId?: string;
    shiftRangeInHours?: number;
    maxHoursPerWeek?: number;
    minHoursPerWeek?: number;
    shiftRangeInMinutes?: number;
    shiftEnd?: string;
    shiftStart?: string;
}

export interface SolverScheduleConfig {
    schedule?: ScheduleEntity;
    planningStartDate?: string; // LocalDate format "YYYY-MM-DD"
    planningEndDate?: string; // LocalDate format "YYYY-MM-DD"
    minRestHoursBetweenShifts?: number;
    maxWeekendShiftsPerStaff?: number;
    preferredMaxConsecutiveDays?: number;
    peakTrafficThreshold?: number;
}

export interface SchedulePlan {
    staffList?: SolverStaff[];
    shiftList?: SolverShift[];
    zoneList?: SolverZone[];
    requirementList?: SolverScheduleRequirement[];
    assignmentList?: SolverShiftAssignment[];
    config?: SolverScheduleConfig;
    score?: string; // HardMediumSoftScore serialized e.g. "0hard/-100medium/-200soft"
    solverStatus?: SolverStatus;
}

// ==========================================
// DTO MODELS
// ==========================================

export interface AutoScheduleRequest {
    branchId: string;
    weekStart: string; // LocalDate format "YYYY-MM-DD"
    weekEnd: string; // LocalDate format "YYYY-MM-DD"
    scheduleName: string;
    holidays?: string[]; // Set of LocalDate strings
    excludedStaffIds?: string[];
}

export interface AutoScheduleResponse {
    scheduleId?: string;
    status?: string; // "GENERATING" | "SUCCESS" | "PARTIAL" | "FAILED"
    message?: string;
}

export interface ScheduleResponse {
    id?: string;
    branchId?: string;
    scheduleName?: string;
    weekStart?: string;
    weekEnd?: string;
    hardScore?: number;
    softScore?: number;
    algorithmUsed?: string;
    generationTimeMs?: number;
    version?: number;
    publishedStatus?: string;
    publishedAt?: string;
    publishedBy?: string;
    createdBy?: string;
    createdAt?: string;
    modifiedBy?: string;
    modifiedAt?: string;
}

export interface ScheduleUpdateForm {
    version: number;
    assignments: ScheduleAssignmentUpdateForm[];
}

export interface ScheduleAssignmentUpdateForm {
    id?: string;
    workDate?: string;
    staffId?: string;
    shiftId?: string;
    zoneId?: string;
    notes?: string;
}

export interface ScheduleAssignmentCreateForm {
    scheduleId: string;
    workDate: string;
    staffId: string;
    shiftId: string;
    zoneId: string;
    actualStart?: string;
    actualEnd?: string;
    isAutoAssigned?: boolean;
    notes?: string;
}

export interface ScheduleAssignmentResponse {
    id?: string;
    scheduleId?: string;
    workDate?: string;
    staffId?: string;
    shiftId?: string;
    zoneId?: string;
    actualStart?: string;
    actualEnd?: string;
    autoAssigned?: boolean;
    notes?: string;
    publishedStatus?: string;
    createdBy?: string;
    createdAt?: string;
    modifiedBy?: string;
    modifiedAt?: string;
}

export interface ScheduleCreateForm {
    branchId: string;
    scheduleName: string;
    weekStart: string;
    weekEnd: string;
}

export interface ScheduleDetailsAssignmentInfo {
    id?: string;
    workDate?: string;
    shiftId?: string;
    zoneId?: string;
    staffId?: string;
    actualStart?: string;
    actualEnd?: string;
    autoAssigned?: boolean;
    notes?: string;
    requirement?: ScheduleDetailsRequirementInfo;
}

export interface ScheduleDetailsRequirementInfo {
    id?: string;
    zoneId?: string;
    shiftId?: string;
    positionId?: string;
    dayType?: DayType;
    specificDate?: string;
    minStaffCount?: number;
    priority?: number;
    type?: RequirementType;
}

export interface ScheduleDetails {
    id?: string;
    branchId?: string;
    scheduleName?: string;
    weekStart?: string;
    weekEnd?: string;
    status?: ScheduleStatus; // string representation of ScheduleStatus e.g. "PUBLISHED"
    version?: number;
    hardScore?: number;
    mediumScore?: number;
    softScore?: number;
    algorithmUsed?: string;
    generationTimeMs?: number;
    note?: string;
    publishedAt?: string;
    publishedBy?: string;
    createdBy?: string;
    createdAt?: string;
    modifiedBy?: string;
    modifiedAt?: string;
    assignments?: ScheduleDetailsAssignmentInfo[];
}

export interface BranchSchedule {
    branchId?: string;
    weekStart?: string;
    weekEnd?: string;
    schedule?: ScheduleDetails;
    staffs?: SolverStaff[];
    shifts?: SolverShift[];
    zones?: SolverZone[];
    requirements?: SolverScheduleRequirement[];
}

export interface StaffScheduleAssignmentInfo {
    id?: string;
    workDate?: string;
    shiftId?: string;
    zoneId?: string;
    staffId?: string;
    actualStart?: string;
    actualEnd?: string;
    autoAssigned?: boolean;
    notes?: string;
}

export interface StaffSchedule {
    staffCode?: string;
    staffName?: string;
    startDate?: string;
    endDate?: string;
    assignments?: StaffScheduleAssignmentInfo[];
    shifts?: SolverShift[];
    zones?: SolverZone[];
}

export interface MonthlyWorkingHoursItem {
    month: number; // 1..12
    totalHours: number | null; // null = future month in current year with no PUBLISHED shifts
    shiftsCount: number;
}

export interface WeeklyWorkingHoursItem {
    index: number; // 1..48 (quarterWeeks) | 1..52/53 (isoWeeks)
    month: number;
    weekInMonth: number; // 1..4 (quarterWeeks) | 0 (isoWeeks)
    startDate: string; // "YYYY-MM-DD"
    endDate: string; // "YYYY-MM-DD"
    totalHours: number | null;
    shiftsCount: number;
}

export interface StaffMonthlyWorkingHoursResponse {
    staffId: string;
    year: number;
    availableYears: number[];
    months: MonthlyWorkingHoursItem[];
    quarterWeeks: WeeklyWorkingHoursItem[];
    isoWeeks: WeeklyWorkingHoursItem[];
}

export interface SkillRequirementForm {
    skillCode: string;
    mandatory?: boolean;
}

export interface ScheduleRequirementCreateForm {
    code: string;
    name: string;
    type: string; // matches RequirementType string format
    branchCode: string;
    shiftCode?: string;
    zoneCode?: string;
    positionCode?: string;
    dayType?: DayType;
    specificDate?: string;
    priority?: number;
    minStaffCount: number;
    effectDate: string;
    expiryDate?: string;
    description?: string;
    skillRequirements: SkillRequirementForm[];
}

export interface ScheduleRequirementUpdateForm {
    name: string;
    type: string;
    shiftCode?: string;
    zoneCode?: string;
    positionCode?: string;
    dayType?: DayType;
    specificDate?: string;
    priority?: number;
    minStaffCount: number;
    effectDate: string;
    expiryDate?: string;
    activeStatus?: string; // matches ActiveStatus string format
    description?: string;
    skillRequirements: SkillRequirementForm[];
}

export interface ResponseSkillRequirementInfo {
    skillId?: string;
    mandatory?: boolean;
}

export interface ScheduleRequirementResponse {
    id?: string;
    code?: string;
    name?: string;
    type?: string; // matches RequirementType string format
    branchId?: string;
    zoneId?: string;
    shiftId?: string;
    positionId?: string;
    dayType?: string; // matches DayType string format
    specificDate?: string;
    priority?: number;
    minStaffCount?: number;
    effectDate?: string;
    expiryDate?: string;
    activeStatus?: string; // matches ActiveStatus string format
    description?: string;
    createdBy?: string;
    createdAt?: string;
    modifiedBy?: string;
    modifiedAt?: string;
    skillRequirements?: ResponseSkillRequirementInfo[];
}

export interface DetailsSkillRequirementInfo {
    id?: string;
    skillId?: string;
    mandatory?: boolean;
}

export interface ScheduleRequirementDetails {
    id?: string;
    code?: string;
    name?: string;
    branchId?: string;
    zoneId?: string;
    shiftId?: string;
    positionId?: string;
    dayType?: string;
    specificDate?: string;
    priority?: number;
    minStaffCount?: number;
    effectDate?: string;
    expiryDate?: string;
    activeStatus?: string;
    createdBy?: string;
    createdAt?: string;
    modifiedBy?: string;
    modifiedAt?: string;
    skillRequirement?: DetailsSkillRequirementInfo[];
}

export interface ScheduleRequirementFilter {
    code?: string | null;
    name?: string | null;
    type?: string | null;
    branchId?: string | null;
    zoneId?: string | null;
    shiftId?: string | null;
    dayType?: DayType | null;
    minStaffCount?: number;
    effectDateFrom?: string | null;
    effectDateTo?: string | null;
    expiryDateFrom?: string | null;
    expiryDateTo?: string | null;
}

export interface DesiredShiftCreateForm {
    shiftCode: string;
    workDate: string;
    reason?: string;
}

export interface DesiredShiftResponse {
    id?: string;
    branchId?: string;
    staffId?: string;
    shiftId?: string;
    workDate?: string;
    reason?: string;
    approveStatus?: string; // matches ApproveStatus
    approvedBy?: string;
    approvedAt?: string;
    createdBy?: string;
    createdAt?: string;
    modifiedBy?: string;
    modifiedAt?: string;
}

export interface DesiredShiftDetails {
    id?: string;
    workDate?: string;
    reason?: string;
}

export interface DesiredShiftFilter {
    shiftId?: string;
    workDateFrom?: string;
    workDateTo?: string;
    approveStatus?: string; // matches ApproveStatus
}

export interface LeaveRequestCreateForm {
    leaveType: string; // matches LeaveType
    leaveKind: string; // matches LeaveKind
    startDate?: string;
    endDate?: string;
    shiftCode?: string;
    shiftDate?: string;
    reason?: string;
}

export interface LeaveRequestUpdateForm {
    staffId?: string;
    shiftId?: string;
    leaveType?: string; // matches LeaveType
    leaveKind?: string; // matches LeaveKind
    startDate?: string;
    endDate?: string;
    shiftDate?: string;
    reason?: string;
    status?: string; // matches ApproveStatus
}

export interface LeaveRequestResponse {
    id?: string;
    staffId?: string;
    leaveType?: string;
    leaveKind?: string;
    startDate?: string;
    endDate?: string;
    shiftId?: string;
    shiftDate?: string;
    reason?: string;
    status?: string; // matches ApproveStatus
    approvedBy?: string;
    approvedAt?: string;
    createdBy?: string;
    createdAt?: string;
    modifiedBy?: string;
    modifiedAt?: string;
}

export interface LeaveRequestFilter {
    branchId?: string | null;
    shiftId?: string | null;
    leaveType?: string | null;
    leaveKind?: string | null;
    leaveStart?: string | null;
    leaveEnd?: string | null;
}

export interface ShiftSwapCreateForm {
    requesterAssignmentId: string;
    swapType: string; // "SWAP" | "GIVE"
    startDate: string;
    endDate: string;
    desiredShiftId?: string;
    desiredWorkDate?: string;
    reason?: string;
    expiresAt?: string;
}

export interface ShiftSwapFilter {
    swapType?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
}

export interface ShiftSwapResponse {
    id: string;
    branchId: string;
    requesterAssignmentId: string;
    targetAssignmentId: Nullable<string>;
    swapType: ShiftSwapType;
    status: ShiftSwapStatus | null;
    reason: Nullable<string>;

    // Requester staff details
    requesterId: string;
    requesterCode: Nullable<string>;
    requesterName: Nullable<string>;

    // Target staff details
    targetId: Nullable<string>;
    targetStaffCode: Nullable<string>;
    targetStaffName: Nullable<string>;

    // Requester assignment details
    requesterWorkDate?: string;
    requesterShiftId?: string;
    requesterZoneId?: string;

    // Target staff assignment details
    targetWorkDate: Nullable<string>;
    targetShiftId: Nullable<string>;
    targetZoneId: Nullable<string>;

    // For SWAP - the shift requester wants
    desiredShiftId: Nullable<string>;
    desiredWorkDate: Nullable<string>;

    // Approve status
    // targetApprovedStatus: ApproveStatus | null;
    managerApprovedStatus: ApproveStatus | null;

    approvedBy: Nullable<string>;
    approvedAt: Nullable<string>;
    acceptedAt: Nullable<string>;
    expiresAt: Nullable<string>;
    version?: number;

    createdBy: string;
    createdAt: string;
    modifiedBy: Nullable<string>;
    modifiedAt: Nullable<string>;
}

// ==========================================
// 5. ENTITY MODELS
// ==========================================

export interface ScheduleEntity extends AuditableEntity {
    id: string;
    branchId: string;
    scheduleName: string;
    weekStart: string;
    weekEnd: string;
    status: ScheduleStatus;
    version: number;
    hardScore?: number;
    mediumScore?: number;
    softScore?: number;
    algorithmUsed?: string;
    generationTimeMs?: number;
    publishedAt?: string;
    publishedBy?: string;
    note?: string;
    assignments?: ScheduleAssignmentEntity[];
}

export interface ScheduleAssignmentEntity extends AuditableEntity {
    id: string;
    schedule?: ScheduleEntity;
    requirement?: ScheduleRequirementEntity;
    workDate: string;
    shiftId: string;
    zoneId?: string;
    staffId?: string;
    actualStart?: string;
    actualEnd?: string;
    autoAssigned?: boolean;
    notes?: string;
}

export interface ScheduleRequirementEntity extends AuditableEntity {
    id: string;
    code: string;
    name: string;
    type?: RequirementType;
    branchId: string;
    zoneId?: string;
    shiftId?: string;
    positionId?: string;
    dayType?: DayType;
    specificDate?: string;
    priority: number;
    minStaffCount: number;
    activeStatus: ActiveStatus;
    effectDate: string;
    expiryDate?: string;
    description?: string;
    skillRequirements?: ScheduleSkillRequirementEntity[];
}

export interface ScheduleSkillRequirementEntity {
    id: string;
    requirement?: ScheduleRequirementEntity;
    skillId: string;
    mandatory: boolean;
}

export interface DesiredShiftEntity extends AuditableEntity {
    id: string;
    branchId: string;
    staffId: string;
    shiftId: string;
    workDate: string;
    reason?: string;
    approveStatus: ApproveStatus;
    approvedBy?: string;
    approvedAt?: string;
}

export interface LeaveRequestEntity extends AuditableEntity {
    id: string;
    branchId: string;
    staffId: string;
    leaveType: LeaveType;
    leaveKind: LeaveKind;
    startDate?: string;
    endDate?: string;
    shiftId?: string;
    shiftDate?: string;
    reason?: string;
    approveStatus: ApproveStatus;
    approvedBy?: string;
    approvedAt?: string;
}

export interface ShiftSwapRequestEntity extends AuditableEntity {
    id: string;
    branchId: string;
    requesterId: string;
    targetId?: string;
    requesterAssignment: ScheduleAssignmentEntity;
    targetAssignment?: ScheduleAssignmentEntity;
    swapType: ShiftSwapType;
    status: ShiftSwapStatus;
    desiredShiftId?: string;
    desiredWorkDate?: string;
    reason?: string;
    targetApprovedStatus: ApproveStatus;
    managerApprovedStatus: ApproveStatus;
    approvedBy?: string;
    approvedAt?: string;
    acceptedAt?: string;
    expiresAt?: string;
    version?: number;
}
