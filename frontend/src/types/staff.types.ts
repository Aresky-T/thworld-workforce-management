export interface StaffResponse {
    id: string;
    code: string;
    fullName: string;
    fullNameNormalized: string;
    avatarUrl: string | null;
    gender: 'M' | 'F' | 'O' | null;
    dateOfBirth: string;
    email: string;
    phone: string;
    address: string;
    status: 'A' | 'D';
    branchId: string | null;
    branchName: string | null;
    positionId: string | null;
    positionName: string | null;
    createdAt: string;
    createdBy: string;
    modifiedAt: string | null;
    modifiedBy: string | null;
}

export interface StaffDetails {
    id: string;
    code: string;
    fullName: string;
    fullNameNormalized: string;
    avatarUrl: string | null;
    gender: string;
    dateOfBirth: string;
    email: string;
    phone: string;
    address: string;
    status: string;
    accountId: string | null;
    createdAt: string;
    createdBy: string;
    modifiedAt: string | null;
    modifiedBy: string | null;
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
    avatarUrl?: string | null;
    gender: string;
    dateOfBirth: string; // LocalDate -> string (ISO: "YYYY-MM-DD")
    email: string;
    phone: string;
    address: string;
    branchId: string;
    positionId?: string | null;
}

export interface StaffUpdateForm {
    fullName: string;
    avatarUrl?: string | null;
    gender: string;
    dateOfBirth: string; // LocalDate -> string (ISO: "YYYY-MM-DD")
    email: string;
    phone: string;
    address: string;
    status?: string;
    branchId: string;
    positionId?: string | null;
    accountId?: string | null; // UUID -> string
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