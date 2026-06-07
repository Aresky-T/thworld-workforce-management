import BaseServiceApi from '@/apis/services';
import type { ApiPromise, PageableParams, SpringPage } from '@/types/api.types';
import type {
    AutoScheduleRequest,
    AutoScheduleResponse,
    SchedulePlan,
    ScoreAnalysis,
    ScheduleUpdateForm,
    ScheduleDetails,
    BranchSchedule,
    StaffSchedule,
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
    saveScheduleJob(jobId: string): ApiPromise<any> {
        return this.postWithAuth(`/api/v1/schedules/jobs/${jobId}/save`);
    }

    createScheduleJob(data: AutoScheduleRequest): ApiPromise<AutoScheduleResponse> {
        return this.postWithAuth('/api/v1/schedules/jobs', data);
    }

    stopScheduleJob(jobId: string): ApiPromise<SchedulePlan> {
        return this.deleteWithAuth(`/api/v1/schedules/jobs/${jobId}`);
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

    publishScheduleById(scheduleId: string): ApiPromise<void> {
        return this.postWithAuth(`/api/v1/schedules/${scheduleId}/publish`);
    }

    updateScheduleById(scheduleId: string, payload: ScheduleUpdateForm): ApiPromise<ScheduleDetails> {
        return this.patchWithAuth(`/api/v1/schedules/${scheduleId}`, payload);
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
    ): ApiPromise<SpringPage<LeaveRequestResponse>> {
        // const pageParams = buildQueryParams(filter, pageable);
        return this.getWithAuth(
            `/api/v1/staff-requests/leave/staff/${staffId}`, { params: { ...filter, ...pageable } }
        );
    }

    getLeaveRequestById(requestId: string): ApiPromise<LeaveRequestResponse> {
        return this.getWithAuth(`/api/v1/staff-requests/leave/${requestId}`);
    }

    approveLeaveRequest(requestId: string): ApiPromise<any> {
        return this.patchWithAuth(`/api/v1/staff-requests/leave/${requestId}/approve`);
    }

    rejectLeaveRequest(requestId: string): ApiPromise<any> {
        return this.patchWithAuth(`/api/v1/staff-requests/leave/${requestId}/reject`);
    }

    createLeaveRequest(payload: LeaveRequestCreateForm): ApiPromise<LeaveRequestResponse> {
        return this.postWithAuth('/api/v1/staff-requests/leave', payload);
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
    ): ApiPromise<SpringPage<DesiredShiftResponse>> {
        return this.getWithAuth(
            `/api/v1/staff-requests/desired-shift/staff/${staffId}`, { params: { ...filter, ...pageable } }
        );
    }

    getDesiredShiftRequestById(requestId: string): ApiPromise<DesiredShiftResponse> {
        return this.getWithAuth(`/api/v1/staff-requests/desired-shift/${requestId}`);
    }

    approveDesiredShiftRequest(requestId: string): ApiPromise<any> {
        return this.patchWithAuth(
            `/api/v1/staff-requests/desired-shift/${requestId}/approve`
        );
    }

    rejectDesiredShiftRequest(requestId: string): ApiPromise<any> {
        return this.patchWithAuth(
            `/api/v1/staff-requests/desired-shift/${requestId}/reject`
        );
    }

    createDesiredShiftRequest(payload: DesiredShiftCreateForm): ApiPromise<DesiredShiftResponse> {
        return this.postWithAuth('/api/v1/staff-requests/desired-shift', payload);
    }

    deleteDesiredShiftRequest(requestId: string): ApiPromise<any> {
        return this.deleteWithAuth(`/api/v1/staff-requests/desired-shift/${requestId}`);
    }

    // --- SCHEDULE REQUIREMENTS ---
    getAllScheduleRequirementsWithFilter(
        filters: ScheduleRequirementFilter,
        pageable: PageableParams = { page: 0, size: 10, sort: ['modifiedAt,desc', 'createdAt,desc'] }
    ): ApiPromise<SpringPage<ScheduleRequirementResponse>> {
        return this.getWithAuth(`/api/v1/schedule-requirements`, { params: { ...filters, ...pageable } });
    }

    createScheduleRequirement(payload: ScheduleRequirementCreateForm): ApiPromise<ScheduleRequirementResponse> {
        return this.postWithAuth('/api/v1/schedule-requirements', payload);
    }

    updateScheduleRequirement(requirementId: string, payload: ScheduleRequirementUpdateForm): ApiPromise<ScheduleRequirementResponse> {
        return this.putWithAuth(
            `/api/v1/schedule-requirements/${requirementId}`,
            payload
        );
    }

    deleteScheduleRequirement(requirementId: string): ApiPromise<any> {
        return this.deleteWithAuth(`/api/v1/schedule-requirements/${requirementId}`);
    }

    // --- SHIFT SWAP REQUESTS ---
    getOpenShiftSwapRequests(
        branchId: string,
        startDate?: string,
        endDate?: string,
        pageable: PageableParams = { page: 0, size: 10, sort: ['createdAt,desc'] }
    ): ApiPromise<SpringPage<ShiftSwapResponse>> {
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
    ): ApiPromise<SpringPage<ShiftSwapResponse>> {
        const combinedFilters: any = { ...filter };
        if (startDate) combinedFilters.startDate = startDate;
        if (endDate) combinedFilters.endDate = endDate;
        return this.getWithAuth(
            `/api/v1/staff-requests/shift-swap/staff/${staffId}`, { params: { ...combinedFilters, ...pageable } }
        );
    }

    createShiftSwapRequest(payload: ShiftSwapCreateForm): ApiPromise<ShiftSwapResponse> {
        return this.postWithAuth('/api/v1/staff-requests/shift-swap', payload);
    }

    acceptShiftSwapRequest(requestId: string): ApiPromise<any> {
        return this.patchWithAuth(`/api/v1/staff-requests/shift-swap/${requestId}/accept`);
    }

    cancelShiftSwapRequest(requestId: string): ApiPromise<any> {
        return this.patchWithAuth(`/api/v1/staff-requests/shift-swap/${requestId}/cancel`);
    }

    approveShiftSwapRequest(requestId: string): ApiPromise<any> {
        return this.patchWithAuth(
            `/api/v1/staff-requests/shift-swap/${requestId}/approve`
        );
    }

    rejectShiftSwapRequest(requestId: string): ApiPromise<any> {
        return this.patchWithAuth(`/api/v1/staff-requests/shift-swap/${requestId}/reject`);
    }

    deleteShiftSwapRequest(requestId: string): ApiPromise<any> {
        return this.deleteWithAuth(`/api/v1/staff-requests/shift-swap/${requestId}`);
    }

    getAcceptedShiftSwapRequests(
        staffId: string,
        startDate?: string,
        endDate?: string,
        filter: ShiftSwapFilter = {},
        pageable: PageableParams = { page: 0, size: 10, sort: ['createdAt,desc'] }
    ): ApiPromise<SpringPage<ShiftSwapResponse>> {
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
    ): ApiPromise<SpringPage<ShiftSwapResponse>> {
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