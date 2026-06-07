import BaseServiceApi from '@/apis/services';
import type { ApiPromise, PageableParams, PaginatedResponse } from '@/types/api.types';
// import { buildQueryParams } from '../../config';
import type { StaffCreateForm, StaffDetails, StaffResponse, StaffUpdateForm } from '@/types/staff.types';
import type {
    PositionResponse,
    PositionDetails,
    PositionCreateForm,
    PositionUpdateForm,
    PositionFilter,
    SkillResponse,
    SkillDetails,
    SkillCreateForm,
    SkillUpdateForm,
    SkillFilter,
    ZoneResponse,
    ZoneDetails,
    ZoneCreateForm,
    ZoneUpdateForm,
    ZoneFilter,
    ShiftResponse,
    ShiftDetails,
    ShiftCreateForm,
    ShiftUpdateForm,
    ShiftFilter,
    StaffContractResponse,
    StaffContractDetails,
    StaffContractCreateForm,
    StaffContractUpdateForm,
    BranchResponse,
    BranchDetails,
    BranchCreateForm,
    BranchUpdateForm,
    BranchFilter,
    LocationResponse,
    LocationDetails,
    LocationCreateForm,
    LocationUpdateForm,
    LocationFilter
} from '@/types/common.types';
import type { NotificationTemplateResponse, NotificationTemplateRequest } from '@/types/notification-template.types';
import type { NotificationDTO } from '@/features/notification/types/notification.types';

export class CommonServiceApi extends BaseServiceApi {
    constructor() {
        super();
    }

    // --- STAFFS ---
    getStaffById(staffId: string): ApiPromise<StaffDetails> {
        return this.getWithAuth(`/api/v1/staffs/${staffId}`);
    }

    getStaffByCode(code: string): ApiPromise<StaffDetails> {
        return this.getWithAuth(`/api/v1/staffs/code/${code}`);
    }

    getAllStaffsWithFilter(filters: any, pageable: PageableParams): ApiPromise<PaginatedResponse<StaffResponse>> {
        return this.getWithAuth(`/api/v1/staffs`, { params: { ...filters, ...pageable } });
    }

    createStaff(data: StaffCreateForm): ApiPromise<StaffResponse> {
        return this.postWithAuth('/api/v1/staffs', data);
    }

    updateStaff(staffId: string, data: StaffUpdateForm): ApiPromise<StaffResponse> {
        return this.putWithAuth(`/api/v1/staffs/${staffId}`, data);
    }

    deleteStaff(staffId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/staffs/${staffId}`);
    }

    // --- POSITIONS ---
    getPositionById(positionId: string): ApiPromise<PositionDetails> {
        return this.getWithAuth(`/api/v1/positions/${positionId}`);
    }

    getAllPositions(size?: number): ApiPromise<PaginatedResponse<PositionResponse>> {
        return this.getWithAuth(`/api/v1/positions?page=0&size=${size || 1000}`);
    }

    getAllPositionsWithFilter(filters: PositionFilter, pageable: PageableParams): ApiPromise<PaginatedResponse<PositionResponse>> {
        return this.getWithAuth(`/api/v1/positions`, { params: { ...filters, ...pageable } });
    }

    createPosition(data: PositionCreateForm): ApiPromise<PositionResponse> {
        return this.postWithAuth('/api/v1/positions', data);
    }

    updatePosition(positionId: string, data: PositionUpdateForm): ApiPromise<PositionResponse> {
        return this.putWithAuth(`/api/v1/positions/${positionId}`, data);
    }

    deletePosition(positionId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/positions/${positionId}`);
    }

    // --- SKILLS ---
    getSkillById(skillId: string): ApiPromise<SkillDetails> {
        return this.getWithAuth(`/api/v1/skills/${skillId}`);
    }

    getAllSkillsWithFilter(filters: SkillFilter, pageable: PageableParams): ApiPromise<PaginatedResponse<SkillResponse>> {
        return this.getWithAuth(`/api/v1/skills`, { params: { ...filters, ...pageable } });
    }

    createSkill(data: SkillCreateForm): ApiPromise<SkillResponse> {
        return this.postWithAuth('/api/v1/skills', data);
    }

    updateSkill(skillId: string, data: SkillUpdateForm): ApiPromise<SkillResponse> {
        return this.putWithAuth(`/api/v1/skills/${skillId}`, data);
    }

    deleteSkill(skillId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/skills/${skillId}`);
    }

    // --- ZONES ---
    getZoneById(zoneId: string): ApiPromise<ZoneDetails> {
        return this.getWithAuth(`/api/v1/zones/${zoneId}`);
    }

    getAllZonesWithFilter(filters: ZoneFilter, pageable: PageableParams): ApiPromise<PaginatedResponse<ZoneResponse>> {
        return this.getWithAuth(`/api/v1/zones`, { params: { ...filters, ...pageable } });
    }

    createZone(data: ZoneCreateForm): ApiPromise<ZoneResponse> {
        return this.postWithAuth('/api/v1/zones', data);
    }

    updateZone(zoneId: string, data: ZoneUpdateForm): ApiPromise<ZoneResponse> {
        return this.putWithAuth(`/api/v1/zones/${zoneId}`, data);
    }

    deleteZone(zoneId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/zones/${zoneId}`);
    }

    // --- SHIFTS ---
    getShiftById(shiftId: string): ApiPromise<ShiftDetails> {
        return this.getWithAuth(`/api/v1/shifts/${shiftId}`);
    }

    getAllShiftsWithFilter(filters: ShiftFilter, pageable: PageableParams): ApiPromise<PaginatedResponse<ShiftResponse>> {
        return this.getWithAuth(`/api/v1/shifts`, { params: { ...filters, ...pageable } });
    }

    createShift(data: ShiftCreateForm): ApiPromise<ShiftResponse> {
        return this.postWithAuth('/api/v1/shifts', data);
    }

    updateShift(shiftId: string, data: ShiftUpdateForm): ApiPromise<ShiftResponse> {
        return this.putWithAuth(`/api/v1/shifts/${shiftId}`, data);
    }

    deleteShift(shiftId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/shifts/${shiftId}`);
    }

    // --- CONTRACTS ---
    getStaffContracts(staffId: string): ApiPromise<PaginatedResponse<StaffContractResponse>> {
        return this.getWithAuth(`/api/v1/staff-contracts?staffId=${staffId}`);
    }

    createContract(data: StaffContractCreateForm): ApiPromise<StaffContractResponse> {
        return this.postWithAuth('/api/v1/staff-contracts', data);
    }

    getContractById(contractId: string): ApiPromise<StaffContractDetails> {
        return this.getWithAuth(`/api/v1/staff-contracts/${contractId}`);
    }

    updateContract(contractId: string, data: StaffContractUpdateForm): ApiPromise<StaffContractResponse> {
        return this.putWithAuth(`/api/v1/staff-contracts/${contractId}`, data);
    }

    deleteContract(contractId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/staff-contracts/${contractId}`);
    }

    // --- BRANCHES ---
    getBranchById(branchId: string): ApiPromise<BranchDetails> {
        return this.getWithAuth(`/api/v1/branches/${branchId}`);
    }

    getAllBranchesWithFilter(filters: BranchFilter = {}, pageable?: PageableParams): ApiPromise<PaginatedResponse<BranchResponse>> {
        return this.getWithAuth(`/api/v1/branches`, { params: { ...filters, ...pageable } });
    }

    createBranch(data: BranchCreateForm): ApiPromise<BranchResponse> {
        return this.postWithAuth('/api/v1/branches', data);
    }

    updateBranch(branchId: string, data: BranchUpdateForm): ApiPromise<BranchResponse> {
        return this.putWithAuth(`/api/v1/branches/${branchId}`, data);
    }

    deleteBranch(branchId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/branches/${branchId}`);
    }

    // --- LOCATIONS ---
    getLocationById(locationId: string): ApiPromise<LocationDetails> {
        return this.getWithAuth(`/api/v1/locations/${locationId}`);
    }

    getAllLocationsWithFilter(filters: LocationFilter = {}, pageable?: PageableParams): ApiPromise<PaginatedResponse<LocationResponse>> {
        return this.getWithAuth(`/api/v1/locations`, { params: { ...filters, ...pageable } });
    }

    createLocation(data: LocationCreateForm): ApiPromise<LocationResponse> {
        return this.postWithAuth('/api/v1/locations', data);
    }

    updateLocation(locationId: string, data: LocationUpdateForm): ApiPromise<LocationResponse> {
        return this.putWithAuth(`/api/v1/locations/${locationId}`, data);
    }

    deleteLocation(locationId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/locations/${locationId}`);
    }

    // --- NOTIFICATION TEMPLATES ---
    getNotificationTemplates(params: { page: number; size: number; search?: string }): ApiPromise<PaginatedResponse<NotificationTemplateResponse>> {
        return this.getWithAuth(`/api/v1/notification-templates`, { params });
    }

    getNotificationTemplateById(id: string): ApiPromise<NotificationTemplateResponse> {
        return this.getWithAuth(`/api/v1/notification-templates/${id}`);
    }

    createNotificationTemplate(data: NotificationTemplateRequest): ApiPromise<NotificationTemplateResponse> {
        return this.postWithAuth('/api/v1/notification-templates', data);
    }

    updateNotificationTemplate(id: string, data: NotificationTemplateRequest): ApiPromise<NotificationTemplateResponse> {
        return this.putWithAuth(`/api/v1/notification-templates/${id}`, data);
    }

    deleteNotificationTemplate(id: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/notification-templates/${id}`);
    }

    // --- USER NOTIFICATIONS ---
    getNotifications(page: number, size: number, unreadOnly: boolean = false): ApiPromise<PaginatedResponse<NotificationDTO>> {
        return this.getWithAuth(`/api/v1/notifications`, { params: { page, size, unreadOnly } });
    }

    getUnseenCount(): ApiPromise<{ count: number }> {
        return this.getWithAuth(`/api/v1/notifications/unseen-count`);
    }

    getUnreadCount(): ApiPromise<{ count: number }> {
        return this.getWithAuth(`/api/v1/notifications/unread-count`);
    }

    seenNotification(ids: string[]): ApiPromise<number> {
        return this.patchWithAuth('/api/v1/notifications/seen', ids);
    }

    markNotificationSeen(id: string): ApiPromise<void> {
        return this.patchWithAuth(`/api/v1/notifications/${id}/seen`);
    }

    markNotificationRead(id: string): ApiPromise<void> {
        return this.patchWithAuth(`/api/v1/notifications/${id}/read`);
    }

    markAllNotificationsRead(): ApiPromise<void> {
        return this.patchWithAuth(`/api/v1/notifications/read-all`);
    }

    deleteNotification(id: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/notifications/${id}`);
    }
}

export const commonServiceApi = new CommonServiceApi();