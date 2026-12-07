
// ==========================================
// BRANCH
// ==========================================

import type { ActiveStatus, BranchLevel } from "./enumerate.types";
import type { Nullable } from "./generic.type";

export interface BranchCreateForm {
    code: string;
    name: string;
    level: string; // BranchLevel e.g. 'BRA', 'HQT', 'REG', 'DEP'
    locationId?: string;
}

export interface BranchUpdateForm {
    name: string;
    level: string;
    locationId?: string;
    status?: string; // ActiveStatus string value
}

export interface BranchResponse {
    id: string;
    code: string;
    name: string;
    level: BranchLevel;
    locationId: Nullable<string>;
    locationName: Nullable<string>;
    status: ActiveStatus;
    createdAt: string; // ISO LocalDateTime string
    createdBy: string;
    modifiedAt: Nullable<string>;
    modifiedBy: Nullable<string>;
}

export interface BranchDetailsLocationInfo {
    id?: string;
    nameVn?: string;
    nameEn?: string;
    nameNormalized?: string;
    level?: string;
}

export interface BranchDetailsZoneInfo {
    id?: string;
    code?: string;
    name?: string;
    capacity?: number;
    description?: string;
    status?: string;
    parentZone?: BranchDetailsZoneInfo | null;
}

export interface BranchDetailsShiftInfo {
    id?: string;
    code?: string;
    name?: string;
    startTime?: string; // LocalTime format "HH:mm:ss"
    endTime?: string; // LocalTime format "HH:mm:ss"
    durationHours?: number;
    shiftType?: string;
    breakMinutes?: number;
    colorCode?: string;
    status?: string;
}

export interface BranchDetails {
    id?: string;
    code?: string;
    name?: string;
    level?: string;
    locationId?: string;
    locationName?: string;
    status?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
    location?: BranchDetailsLocationInfo | null;
    shifts?: BranchDetailsShiftInfo[];
    zones?: BranchDetailsZoneInfo[];
}

export interface BranchFilter {
    code?: string;
    name?: string;
    level?: string;
    status?: string;
    locationId?: string;
}

// ==========================================
// ZONE
// ==========================================

export interface ZoneCreateForm {
    code: string;
    name: string;
    branchId: string;
    parentId?: string;
    capacity?: number;
    description?: string;
}

export interface ZoneUpdateForm {
    name: string;
    branchId: string;
    parentId?: string;
    capacity?: number;
    description?: string;
    status?: string;
}

export interface ZoneResponse {
    id: string;
    code: string;
    name: string;
    branchId: string;
    branchName: string;
    parentId: Nullable<string>;
    parentName: Nullable<string>;
    capacity: Nullable<number>;
    status: string;
    createdAt: string;
    createdBy: string;
    modifiedAt: Nullable<string>;
    modifiedBy: Nullable<string>;
}

export interface ZoneDetailsBranchInfo {
    id?: string;
    code?: string;
    name?: string;
    status?: string;
}

export interface ZoneDetailsParentZoneInfo {
    id?: string;
    code?: string;
    name?: string;
    capacity?: number;
    description?: string;
    status?: string;
}

export interface ZoneDetails {
    id?: string;
    code?: string;
    name?: string;
    capacity?: number;
    description?: string;
    status?: ActiveStatus;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
    branch?: Nullable<ZoneDetailsBranchInfo>;
    parentZone?: Nullable<ZoneDetailsParentZoneInfo>;
}

export interface ZoneFilter {
    code?: string;
    name?: string;
    branchId?: string | null;
    status?: string | null;
}

// ==========================================
// POSITION
// ==========================================

export interface PositionCreateFormSkillForm {
    code: string;
    mandatory?: boolean;
}

export interface PositionCreateForm {
    code: string;
    name: string;
    description?: string;
    skills: PositionCreateFormSkillForm[];
}

export interface PositionUpdateFormSkillForm {
    code: string;
    mandatory?: boolean;
}

export interface PositionUpdateForm {
    name: string;
    description?: string;
    skills: PositionUpdateFormSkillForm[];
}

export interface PositionResponse {
    id?: string;
    code?: string;
    name?: string;
    description?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
}

export interface PositionDetailsSkillInfo {
    id?: string;
    code?: string;
    name?: string;
    status?: string;
    mandatory?: boolean;
}

export interface PositionDetails {
    id?: string;
    code?: string;
    name?: string;
    description?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
    skills?: PositionDetailsSkillInfo[];
}

export interface PositionFilter {
    code?: string;
    name?: string;
}

export interface MultipleSkillAddingFormSkillRequest {
    skillCode: string;
    mandatory?: boolean;
}

export interface MultipleSkillAddingForm {
    positionCode: string;
    skills: MultipleSkillAddingFormSkillRequest[];
}

export interface MultipleStaffAddingForm {
    positionCode: string;
    staffCodes: string[];
}

export interface SingleSkillAddingForm {
    positionCode?: string;
    skillCode?: string;
    mandatory?: boolean;
}

export interface SingleStaffAddingForm {
    staffCode?: string;
    positionCode?: string;
}

// ==========================================
// SKILL
// ==========================================

export interface SkillCreateForm {
    code: string;
    name: string;
    description?: string;
}

export interface SkillUpdateForm {
    name: string;
    description?: string;
    status?: string;
}

export interface SkillResponse {
    id?: string;
    code?: string;
    name?: string;
    status?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
}

export interface SkillDetails {
    id?: string;
    code?: string;
    name?: string;
    status?: string;
    description?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
}

export interface SkillFilter {
    code?: string;
    name?: string;
    status?: string;
}

// ==========================================
// SHIFT
// ==========================================

export interface ShiftCreateForm {
    code: string;
    name: string;
    startTime: string; // LocalTime format "HH:mm:ss"
    endTime: string; // LocalTime format "HH:mm:ss"
    durationHours: number;
    shiftType: string; // ShiftType e.g. 'MORNING'
    breakMinutes?: number;
    branchId: string;
    colorCode?: string;
}

export interface ShiftUpdateForm {
    name?: string;
    startTime?: string;
    endTime?: string;
    durationHours?: number;
    shiftType?: string;
    breakMinutes?: number;
    branchId?: string;
    colorCode?: string;
    status?: string;
}

export interface ShiftResponse {
    id: string;
    code: string;
    name: string;
    startTime: string;
    endTime: string;
    durationHours: Nullable<number>;
    shiftType: string;
    breakMinutes: Nullable<number>;
    branchId: string;
    branchName: string;
    colorCode: string;
    status: ActiveStatus;
    createdAt: string;
    createdBy: string;
    modifiedAt: Nullable<string>;
    modifiedBy: Nullable<string>;
}

export interface ShiftDetails {
    id?: string;
    code?: string;
    name?: string;
    startTime?: string;
    endTime?: string;
    durationHours?: number;
    shiftType?: string;
    breakMinutes?: number;
    branchId?: string;
    branchCode?: string;
    branchName?: string;
    colorCode?: string;
    status?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
}

export interface ShiftFilter {
    code?: string;
    name?: string;
    branchId?: string | null;
    shiftType?: string | null;
    status?: string | null;
}

// ==========================================
// STAFF CONTRACT
// ==========================================

export interface StaffContractCreateForm {
    staffId: string;
    contractType: string; // ContractType string e.g. 'FULL_TIME'
    effectiveFrom: string; // LocalDate format "YYYY-MM-DD"
    effectiveTo: string; // LocalDate format "YYYY-MM-DD"
    maxHoursPerWeek?: number;
    minHoursPerWeek?: number;
}

export interface StaffContractUpdateForm {
    contractType: string;
    effectiveFrom: string;
    effectiveTo?: string | null;
    maxHoursPerWeek?: number;
    minHoursPerWeek?: number;
    status?: string; // ContractStatus e.g. 'A', 'D'
}

export interface StaffContractResponse {
    id?: string;
    staffId?: string;
    staffName?: string;
    contractNumber?: string;
    contractType?: string;
    effectiveFrom?: string;
    effectiveTo?: string;
    maxHoursPerWeek?: number;
    minHoursPerWeek?: number;
    status?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
}

export interface StaffContractDetailsStaffInfo {
    id?: string;
    code?: string;
    fullName?: string;
    branchCode?: string;
}

export interface StaffContractDetails {
    id?: string;
    contractNumber?: string;
    contractType?: string;
    effectiveFrom?: string;
    effectiveTo?: string;
    maxHoursPerWeek?: number;
    minHoursPerWeek?: number;
    status?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
    staff?: StaffContractDetailsStaffInfo | null;
}

export interface StaffContractFilter {
    staffId?: string;
    contractNumber?: string;
    contractType?: string;
    status?: string;
}

// ==========================================
// LOCATION
// ==========================================

export interface LocationCreateForm {
    nameVn: string;
    nameEn: string;
    nameNormalized: string;
    level: string; // LocationLevel string e.g. 'CTR', 'PRO'
    parentId?: string;
}

export interface LocationUpdateForm {
    nameVn?: string;
    nameEn?: string;
    nameNormalized?: string;
    level?: string;
    parentId?: string;
}

export interface LocationResponse {
    id?: string;
    nameVn?: string;
    nameEn?: string;
    nameNormalized?: string;
    level?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
}

export interface LocationDetailsParentInfo {
    id?: string;
    nameVn?: string;
    nameEn?: string;
    nameNormalized?: string;
    level?: string;
    parent?: LocationDetailsParentInfo | null;
}

export interface LocationDetails {
    id?: string;
    nameVn?: string;
    nameEn?: string;
    nameNormalized?: string;
    level?: string;
    parent?: LocationDetailsParentInfo | null;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
}

export interface LocationFilter {
    nameVn?: string;
    nameEn?: string;
    nameNormalized?: string;
    level?: string;
}

// ==========================================
// SYSVAR
// ==========================================

export interface SysvarCreateForm {
    varName: string;
    varValue: string;
    varDescription?: string;
}

export interface SysvarUpdateForm {
    varValue: string;
    varDescription?: string;
}

export interface SysvarResponse {
    id?: string;
    varName?: string;
    varValue?: string;
}

export interface SysvarDetails {
    id?: string;
    varName?: string;
    varValue?: string;
    varDescription?: string;
}

export interface SysvarFilter {
    varName?: string;
}

// ==========================================
// STAFF SKILL
// ==========================================

export interface StaffSkillBatchRequest {
    staffCode: string;
    skillCodes: string[];
}

export interface StaffSkillCreateForm {
    staffId: string;
    skillId: string;
    proficiency: string; // Proficiency e.g. 'BASIC', 'EXPERT'
}

export interface StaffSkillUpdateForm {
    proficiency?: string;
}

export interface StaffSkillResponse {
    id?: string;
    staffId?: string;
    staffName?: string;
    skillId?: string;
    skillName?: string;
    skillCode?: string;
    proficiency?: string;
}

export interface StaffSkillDetails {
    id?: string;
    staffId?: string;
    staffName?: string;
    skillId?: string;
    skillName?: string;
    skillCode?: string;
    proficiency?: string;
}

export interface StaffSkillFilter {
    staffId?: string;
    skillId?: string;
    proficiency?: string;
}
