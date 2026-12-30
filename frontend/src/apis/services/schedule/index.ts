import BaseServiceApi, { type IdempotentRequestConfig } from '@/apis/services';
import type { ApiPromise, PageableParams, PaginatedResponse } from '@/types/api.types';
import type {
    AutoScheduleRequest,
    AutoScheduleResponse,
    SchedulePlan,
    ScoreAnalysis,
    ScheduleUpdateForm,
    ScheduleDetails,
    BranchSchedule,
    StaffSchedule,
    StaffMonthlyWorkingHoursResponse,
    LeaveRequestResponse,
    LeaveRequestFilter,
    LeaveRequestCreateForm,
    DesiredShiftResponse,
    DesiredShiftFilter,
    DesiredShiftCreateForm,
    ScheduleRequirementFilter,
    ScheduleRequirementResponse,
    ScheduleRequirementCreateForm,
    ScheduleRequirementUpdateForm,
    ShiftSwapResponse,
    ShiftSwapFilter,
    ShiftSwapCreateForm
} from '@/types/schedule.types';
// import { buildQueryParams } from '../../config';

export class ScheduleServiceApi extends BaseServiceApi {
    constructor() {
        super();
    }

    // --- JOBS & SOLVER ---
    saveScheduleJob(jobId: string, config?: IdempotentRequestConfig): ApiPromise<any> {
        return this.postWithIdempotency(`/api/v1/schedules/jobs/${jobId}/save`, null, config);
    }

    createScheduleJob(data: AutoScheduleRequest, config?: IdempotentRequestConfig): ApiPromise<AutoScheduleResponse> {
        return this.postWithIdempotency('/api/v1/schedules/jobs', data, config);
    }

    stopScheduleJob(jobId: string): ApiPromise<SchedulePlan> {
        return this.postWithAuth(`/api/v1/schedules/jobs/${jobId}/terminate`);
    }

    deleteScheduleJob(jobId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/schedules/jobs/${jobId}`)
    }

    clearAllScheduleJobs(): ApiPromise<any> {
        return this.deleteWithAuth('/api/v1/schedules/jobs');
    }

    analyzeScheduleJob(jobId: string): ApiPromise<ScoreAnalysis> {
        return this.postWithAuth(`/api/v1/schedules/jobs/${jobId}/analyze`);
    }

    getScheduleJobById(jobId: string): ApiPromise<SchedulePlan> {
        return this.getWithAuth(`/api/v1/schedules/jobs/${jobId}`);
    }

    publishScheduleById(scheduleId: string, config?: IdempotentRequestConfig): ApiPromise<void> {
        return this.postWithIdempotency(`/api/v1/schedules/${scheduleId}/publish`, null, config);
    }

    updateScheduleById(scheduleId: string, payload: ScheduleUpdateForm): ApiPromise<ScheduleDetails> {
        return this.patchWithAuth(`/api/v1/schedules/${scheduleId}`, payload);
    }

    deleteScheduleById(scheduleId: string): ApiPromise<void> {
        return this.deleteWithAuth(`/api/v1/schedules/${scheduleId}`);
    }

    // --- BRANCH SCHEDULE ASSIGNMENTS ---
    getBranchSchedule(branchId: string, weekStart: string, weekEnd: string): ApiPromise<BranchSchedule> {
        return this.getWithAuth(
            `/api/v1/schedules/branch/${branchId}?weekStart=${weekStart}&weekEnd=${weekEnd}`
        );
    }

    // --- STAFF SCHEDULE ASSIGNMENTS ---
    getStaffSchedule(staffId: string, startDate: string, endDate: string): ApiPromise<StaffSchedule> {
        return this.getWithAuth(
            `/api/v1/schedules/staff/${staffId}?startDate=${startDate}&endDate=${endDate}`
        );
    }

    getStaffMonthlyWorkingHours(
        staffId: string,
        year: number
    ): ApiPromise<StaffMonthlyWorkingHoursResponse> {
        return this.getWithAuth(`/api/v1/schedules/staff/${staffId}/monthly-hours`, {
            params: { year },
        });
    }

    // --- LEAVE REQUESTS ---
    getLeaveRequestsByBranchId(
        branchId: string,
        weekStart: string,
        weekEnd: string
    ): ApiPromise<LeaveRequestResponse[]> {
        return this.getWithAuth(
            `/api/v1/staff-requests/leave/branch/${branchId}?weekStart=${weekStart}&weekEnd=${weekEnd}`
        );
    }

    getLeaveRequestsForStaff(
        staffId: string,
        filter: LeaveRequestFilter = {},
        pageable: PageableParams = { page: 0, size: 10, sort: ['createdAt,desc'] }
    ): ApiPromise<PaginatedResponse<LeaveRequestResponse>> {
        // const pageParams = buildQueryParams(filter, pageable);
        return this.getWithAuth(
            `/api/v1/staff-requests/leave/staff/${staffId}`, { params: { ...filter, ...pageable } }
        );
    }

    getLeaveRequestById(requestId: string): ApiPromise<LeaveRequestResponse> {
        return this.getWithAuth(`/api/v1/staff-requests/leave/${requestId}`);
    }

    approveLeaveRequest(requestId: string, config?: IdempotentRequestConfig): ApiPromise<any> {
        return this.patchWithIdempotency(`/api/v1/staff-requests/leave/${requestId}/approve`, null, config);
    }

    rejectLeaveRequest(requestId: string, config?: IdempotentRequestConfig): ApiPromise<any> {
        return this.patchWithIdempotency(`/api/v1/staff-requests/leave/${requestId}/reject`, null, config);
    }

    createLeaveRequest(payload: LeaveRequestCreateForm, config?: IdempotentRequestConfig): ApiPromise<LeaveRequestResponse> {
        return this.postWithIdempotency('/api/v1/staff-requests/leave', payload, config);
    }

    deleteLeaveRequest(requestId: string): ApiPromise<any> {
        return this.deleteWithAuth(`/api/v1/staff-requests/leave/${requestId}`);
    }

    // --- DESIRED SHIFTS ---
    getDesiredShiftRequestsByBranchId(
        branchId: string,
        weekStart: string,
        weekEnd: string
    ): ApiPromise<DesiredShiftResponse[]> {
        return this.getWithAuth(
            `/api/v1/staff-requests/desired-shift/branch/${branchId}?weekStart=${weekStart}&weekEnd=${weekEnd}`
        );
    }

    getDesiredShiftsForStaff(
        staffId: string,
        filter: DesiredShiftFilter = {},
        pageable: PageableParams = { page: 0, size: 10, sort: ['createdAt,desc'] }
    ): ApiPromise<PaginatedResponse<DesiredShiftResponse>> {
        return this.getWithAuth(
            `/api/v1/staff-requests/desired-shift/staff/${staffId}`, { params: { ...filter, ...pageable } }
        );
    }

    getDesiredShiftRequestById(requestId: string): ApiPromise<DesiredShiftResponse> {
        return this.getWithAuth(`/api/v1/staff-requests/desired-shift/${requestId}`);
    }

    approveDesiredShiftRequest(requestId: string, config?: IdempotentRequestConfig): ApiPromise<any> {
        return this.patchWithIdempotency(
            `/api/v1/staff-requests/desired-shift/${requestId}/approve`,
            null,
            config
        );
    }

    rejectDesiredShiftRequest(requestId: string, config?: IdempotentRequestConfig): ApiPromise<any> {
        return this.patchWithIdempotency(
            `/api/v1/staff-requests/desired-shift/${requestId}/reject`,
            null,
            config
        );
    }

    createDesiredShiftRequest(payload: DesiredShiftCreateForm, config?: IdempotentRequestConfig): ApiPromise<DesiredShiftResponse> {
        return this.postWithIdempotency('/api/v1/staff-requests/desired-shift', payload, config);
    }

    deleteDesiredShiftRequest(requestId: string): ApiPromise<any> {
        return this.deleteWithAuth(`/api/v1/staff-requests/desired-shift/${requestId}`);
    }

    // --- SCHEDULE REQUIREMENTS ---
    getAllScheduleRequirementsWithFilter(
        filters: ScheduleRequirementFilter,
        pageable: PageableParams = { page: 0, size: 10, sort: ['modifiedAt,desc', 'createdAt,desc'] }
    ): ApiPromise<PaginatedResponse<ScheduleRequirementResponse>> {
        return this.getWithAuth(`/api/v1/schedule-requirements`, { params: { ...filters, ...pageable } });
    }

    createScheduleRequirement(payload: ScheduleRequirementCreateForm): ApiPromise<ScheduleRequirementResponse> {
        return this.postWithIdempotency('/api/v1/schedule-requirements', payload);
    }

    updateScheduleRequirement(requirementId: string, payload: ScheduleRequirementUpdateForm): ApiPromise<ScheduleRequirementResponse> {
        return this.putWithIdempotency(
            `/api/v1/schedule-requirements/${requirementId}`,
            payload
        );
    }

    deleteScheduleRequirement(requirementId: string): ApiPromise<any> {
        return this.deleteWithAuth(`/api/v1/schedule-requirements/${requirementId}`);
    }

    // --- SHIFT SWAP REQUESTS ---
    getShiftSwapRequestById(requestId: string): ApiPromise<ShiftSwapResponse> {
        return this.getWithAuth(`/api/v1/staff-requests/shift-swap/${requestId}`);
    }

    getOpenShiftSwapRequests(
        branchId: string,
        startDate?: string,
        endDate?: string,
        pageable: PageableParams = { page: 0, size: 10, sort: ['createdAt,desc'] }
    ): ApiPromise<PaginatedResponse<ShiftSwapResponse>> {
        const filters: any = {};
        if (startDate) filters.startDate = startDate;
        if (endDate) filters.endDate = endDate;
        return this.getWithAuth(
            `/api/v1/staff-requests/shift-swap/branch/${branchId}`, { params: { ...filters, ...pageable } }
        );
    }

    getShiftSwapRequestsForStaff(
        staffId: string,
        startDate?: string,
        endDate?: string,
        filter: ShiftSwapFilter = {},
        pageable: PageableParams = { page: 0, size: 10, sort: ['createdAt,desc'] }
    ): ApiPromise<PaginatedResponse<ShiftSwapResponse>> {
        const combinedFilters: any = { ...filter };
        if (startDate) combinedFilters.startDate = startDate;
        if (endDate) combinedFilters.endDate = endDate;
        return this.getWithAuth(
            `/api/v1/staff-requests/shift-swap/staff/${staffId}`, { params: { ...combinedFilters, ...pageable } }
        );
    }

    createShiftSwapRequest(payload: ShiftSwapCreateForm, config?: IdempotentRequestConfig): ApiPromise<ShiftSwapResponse> {
        return this.postWithIdempotency('/api/v1/staff-requests/shift-swap', payload, config);
    }

    acceptShiftSwapRequest(requestId: string, version: number, config?: IdempotentRequestConfig): ApiPromise<any> {
        return this.patchWithIdempotency(`/api/v1/staff-requests/shift-swap/${requestId}/accept`, { version }, config);
    }

    cancelShiftSwapRequest(requestId: string, version: number, config?: IdempotentRequestConfig): ApiPromise<any> {
        return this.patchWithIdempotency(`/api/v1/staff-requests/shift-swap/${requestId}/cancel`, { version }, config);
    }

    approveShiftSwapRequest(requestId: string, version: number, config?: IdempotentRequestConfig): ApiPromise<any> {
        return this.patchWithIdempotency(
            `/api/v1/staff-requests/shift-swap/${requestId}/approve`,
            { version },
            config
        );
    }

    rejectShiftSwapRequest(requestId: string, version: number, config?: IdempotentRequestConfig): ApiPromise<any> {
        return this.patchWithIdempotency(`/api/v1/staff-requests/shift-swap/${requestId}/reject`, { version }, config);
    }

    deleteShiftSwapRequest(requestId: string, version: number): ApiPromise<any> {
        return this.deleteWithAuth(`/api/v1/staff-requests/shift-swap/${requestId}`, { data: { version } });
    }

    getAcceptedShiftSwapRequests(
        staffId: string,
        startDate?: string,
        endDate?: string,
        filter: ShiftSwapFilter = {},
        pageable: PageableParams = { page: 0, size: 10, sort: ['createdAt,desc'] }
    ): ApiPromise<PaginatedResponse<ShiftSwapResponse>> {
        const combinedFilters: any = { ...filter };
        if (startDate) combinedFilters.startDate = startDate;
        if (endDate) combinedFilters.endDate = endDate;
        return this.getWithAuth(
            `/api/v1/staff-requests/shift-swap/accepted/${staffId}`, { params: { ...combinedFilters, ...pageable } }
        );
    }

    getBranchShiftSwapRequestsForManager(
        branchId: string,
        startDate?: string,
        endDate?: string,
        status: string = '',
        pageable: PageableParams = { page: 0, size: 50, sort: ['createdAt,desc'] }
    ): ApiPromise<PaginatedResponse<ShiftSwapResponse>> {
        const filters: any = {};
        if (startDate) filters.startDate = startDate;
        if (endDate) filters.endDate = endDate;
        if (status) filters.status = status;
        return this.getWithAuth(
            `/api/v1/staff-requests/shift-swap/branch/${branchId}/manager`, { params: { ...filters, ...pageable } }
        );
    }
}

export const scheduleServiceApi = new ScheduleServiceApi();