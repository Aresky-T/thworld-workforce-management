import type { ActiveStatus, Gender } from "./enumerate.types";
import type { Nullable } from "./generic.type";

export interface StaffResponse {
    id: string;
    code: string;
    fullName: string;
    fullNameNormalized: string;
    avatarUrl: Nullable<string>;
    gender: Nullable<Gender>;
    dateOfBirth: string;
    email: string;
    phone: string;
    address: string;
    status: ActiveStatus;
    branchId: Nullable<string>;
    branchName: Nullable<string>;
    positionId: Nullable<string>;
    positionName: Nullable<string>;
    createdAt: string;
    createdBy: string;
    modifiedAt: Nullable<string>;
    modifiedBy: Nullable<string>;
}

export interface StaffDetails {
    id: string;
    code: string;
    fullName: string;
    fullNameNormalized: string;
    avatarUrl: Nullable<string>;
    gender: Nullable<Gender>;
    dateOfBirth: string;
    email: string;
    phone: string;
    address: string;
    status: ActiveStatus;
    accountId: Nullable<string>;
    createdAt: string;
    createdBy: string;
    modifiedAt: Nullable<string>;
    modifiedBy: Nullable<string>;
    branch: BranchInfo | null;
    position: PositionInfo | null;
    contracts: ContractInfo[];
    skills: SkillInfo[];
}

export interface BranchInfo {
    id: string;
    code: string;
    name: string;
    status: string;
}

export interface PositionInfo {
    id: string;
    code: string;
    name: string;
}

export interface ContractInfo {
    id: string;
    contractNumber: string;
    contractType: string;
    contractStatus: string;
    effectiveFrom: string; // LocalDate -> string
    effectiveTo: string;   // LocalDate -> string
    maxHoursPerWeek: number; // BigDecimal -> number
    minHoursPerWeek: number;
}

export interface SkillInfo {
    id: string;
    code: string;
    name: string;
    status: string;
}

export interface StaffCreateForm {
    fullName: string;
    fullNameNormalized: string; // uppercase, no accents, single spaces only
    avatarUrl?: Nullable<string>;
    gender: string;
    dateOfBirth: string; // LocalDate -> string (ISO: "YYYY-MM-DD")
    email: string;
    phone: string;
    address: string;
    branchId: string;
    positionId?: Nullable<string>;
}

export interface StaffUpdateForm {
    fullName: string;
    avatarUrl?: Nullable<string>;
    gender: string;
    dateOfBirth: string; // LocalDate -> string (ISO: "YYYY-MM-DD")
    email: string;
    phone: string;
    address: string;
    status?: string;
    branchId: string;
    positionId?: Nullable<string>;
    accountId?: Nullable<string>; // UUID -> string
}

export interface StaffFilter {
    code?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    status?: string;
    branchId?: string;
    positionId?: string;
}

export interface StaffPositionUpdateForm {
    staffCode: string;
    positionCode: string;
}

export interface StaffAccountResponse {
    email: string;
    username: string;
    role: string;
}