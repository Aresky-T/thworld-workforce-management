import { buildPageableParams, getHeaders, SCHEDULE_API_BASE } from "../api/index.js";

// --- JOBS & SOLVER ---
export function saveScheduleJobApi(jobId) {
    return fetch(`${SCHEDULE_API_BASE}/jobs/${jobId}/save`, {
        method: 'POST',
        headers: getHeaders()
    });
}

export function createScheduleJobApi({ branchId, scheduleName, weekStart, weekEnd }) {
    return fetch(`${SCHEDULE_API_BASE}/jobs`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ branchId, scheduleName, weekStart, weekEnd })
    });
}

export function stopScheduleJobApi(jobId) {
    return fetch(`${SCHEDULE_API_BASE}/jobs/${jobId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function clearAllScheduleJobsApi() {
    return fetch(`${SCHEDULE_API_BASE}/jobs`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function analyzeScheduleJobApi(jobId) {
    return fetch(`${SCHEDULE_API_BASE}/jobs/${jobId}/analyze`, {
        method: 'POST',
        headers: getHeaders()
    });
}

export function getScheduleJobByIdApi(jobId) {
    return fetch(`${SCHEDULE_API_BASE}/jobs/${jobId}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function publishScheduleByIdApi(scheduleId) {
    return fetch(`${SCHEDULE_API_BASE}/${scheduleId}/publish`, {
        method: 'POST',
        headers: getHeaders()
    });
}

export function updateScheduleByIdApi(scheduleId, payload) {
    return fetch(`${SCHEDULE_API_BASE}/${scheduleId}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
}

// --- BRANCH SCHEDULE ASSIGNMENTS ---
export function getBranchScheduleApi(branchId, weekStart, weekEnd) {
    return fetch(`${SCHEDULE_API_BASE}/branch/${branchId}?weekStart=${weekStart}&weekEnd=${weekEnd}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

// --- STAFF SCHEDULE ASSIGNMENTS ---
export function getStaffScheduleApi(staffId, startDate, endDate) {
    return fetch(`${SCHEDULE_API_BASE}/staff/${staffId}?startDate=${startDate}&endDate=${endDate}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

// --- LEAVE REQUESTS ---
export function getLeaveRequestsByBranchIdApi(branchId, weekStart, weekEnd) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/leave/branch/${branchId}?weekStart=${weekStart}&weekEnd=${weekEnd}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getLeaveRequestsForStaffApi(staffId, filter = {}, pageable = { page: 0, size: 10, sort: ["createdAt,desc"] }) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    const pageParams = buildPageableParams(pageable);
    if (filter.leaveType) pageParams.append('leaveType', filter.leaveType);
    if (filter.leaveKind) pageParams.append('leaveKind', filter.leaveKind);
    if (filter.leaveStart) pageParams.append('leaveStart', filter.leaveStart);
    if (filter.leaveEnd) pageParams.append('leaveEnd', filter.leaveEnd);
    if (filter.shiftId) pageParams.append('shiftId', filter.shiftId);

    return fetch(`${base}/staff-requests/leave/staff/${staffId}?${pageParams.toString()}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function approveLeaveRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/leave/${requestId}/approve`, {
        method: 'PATCH',
        headers: getHeaders()
    });
}

export function rejectLeaveRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/leave/${requestId}/reject`, {
        method: 'PATCH',
        headers: getHeaders()
    });
}

// --- DESIRED SHIFTS ---
export function getDesiredShiftRequestsByBranchIdApi(branchId, weekStart, weekEnd) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/desired-shift/branch/${branchId}?weekStart=${weekStart}&weekEnd=${weekEnd}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getDesiredShiftsForStaffApi(staffId, filter = {}, pageable = { page: 0, size: 10, sort: ["createdAt,desc"] }) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    const pageParams = buildPageableParams(pageable);
    if (filter.shiftId) pageParams.append('shiftId', filter.shiftId);
    if (filter.workDateFrom) pageParams.append('workDateFrom', filter.workDateFrom);
    if (filter.workDateTo) pageParams.append('workDateTo', filter.workDateTo);
    if (filter.approveStatus) pageParams.append('approveStatus', filter.approveStatus);

    return fetch(`${base}/staff-requests/desired-shift/staff/${staffId}?${pageParams.toString()}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function approveDesiredShiftRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/desired-shift/${requestId}/approve`, {
        method: 'PATCH',
        headers: getHeaders()
    });
}

export function rejectDesiredShiftRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/desired-shift/${requestId}/reject`, {
        method: 'PATCH',
        headers: getHeaders()
    });
}

// --- SCHEDULE REQUIREMENTS ---
export function getAllScheduleRequirementsWithFilterApi(
    { branchId, zoneId, shiftId, dayType, minStaffCount, effectDateFrom, effectDateTo, expiryDateFrom, expiryDateTo },
    { page, size, sort = ["modifiedAt,desc", "createdAt,desc"] }
) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    let url = `${base}/schedule-requirements?branchId=${branchId}&${buildPageableParams({ page, size, sort })}`;
    if (zoneId) url += `&zoneId=${encodeURIComponent(zoneId)}`;
    if (shiftId) url += `&shiftId=${encodeURIComponent(shiftId)}`;
    if (dayType) url += `&dayType=${encodeURIComponent(dayType)}`;
    if (minStaffCount) url += `&minStaffCount=${encodeURIComponent(minStaffCount)}`;
    if (effectDateFrom) url += `&effectDateFrom=${encodeURIComponent(effectDateFrom)}`;
    if (effectDateTo) url += `&effectDateTo=${encodeURIComponent(effectDateTo)}`;
    if (expiryDateFrom) url += `&expiryDateFrom=${encodeURIComponent(expiryDateFrom)}`;
    if (expiryDateTo) url += `&expiryDateTo=${encodeURIComponent(expiryDateTo)}`;

    return fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function createScheduleRequirementApi(payload) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/schedule-requirements`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
}

export function updateScheduleRequirementApi(requirementId, payload) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/schedule-requirements/${requirementId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
}

export function deleteScheduleRequirementApi(requirementId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/schedule-requirements/${requirementId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function createLeaveRequestApi(payload) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/leave`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
}

export function deleteLeaveRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/leave/${requestId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function createDesiredShiftRequestApi(payload) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/desired-shift`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
}

export function deleteDesiredShiftRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/desired-shift/${requestId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

// --- SHIFT SWAP REQUESTS ---
export function getOpenShiftSwapRequestsApi(branchId, startDate, endDate, pageable = { page: 0, size: 10, sort: ["createdAt,desc"] }) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    const pageParams = buildPageableParams(pageable);
    if (startDate) pageParams.append('startDate', startDate);
    if (endDate) pageParams.append('endDate', endDate);
    return fetch(`${base}/staff-requests/shift-swap/branch/${branchId}?${pageParams.toString()}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getShiftSwapRequestsForStaffApi(staffId, startDate, endDate, filter = {}, pageable = { page: 0, size: 10, sort: ["createdAt,desc"] }) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    const pageParams = buildPageableParams(pageable);
    if (startDate) pageParams.append('startDate', startDate);
    if (endDate) pageParams.append('endDate', endDate);
    if (filter.swapType) pageParams.append('swapType', filter.swapType);
    if (filter.status) pageParams.append('status', filter.status);
    if (filter.dateFrom) pageParams.append('dateFrom', filter.dateFrom);
    if (filter.dateTo) pageParams.append('dateTo', filter.dateTo);

    return fetch(`${base}/staff-requests/shift-swap/staff/${staffId}?${pageParams.toString()}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function createShiftSwapRequestApi(payload) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/shift-swap`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
}

export function acceptShiftSwapRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/shift-swap/${requestId}/accept`, {
        method: 'PATCH',
        headers: getHeaders()
    });
}

export function cancelShiftSwapRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/shift-swap/${requestId}/cancel`, {
        method: 'PATCH',
        headers: getHeaders()
    });
}

export function approveShiftSwapRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/shift-swap/${requestId}/approve`, {
        method: 'PATCH',
        headers: getHeaders()
    });
}

export function rejectShiftSwapRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/shift-swap/${requestId}/reject`, {
        method: 'PATCH',
        headers: getHeaders()
    });
}

export function deleteShiftSwapRequestApi(requestId) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/shift-swap/${requestId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function getAcceptedShiftSwapRequestsApi(staffId, startDate, endDate, filter = {}, pageable = { page: 0, size: 10, sort: ["createdAt,desc"] }) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    const pageParams = buildPageableParams(pageable);
    if (startDate) pageParams.append('startDate', startDate);
    if (endDate) pageParams.append('endDate', endDate);
    if (filter.swapType) pageParams.append('swapType', filter.swapType);
    if (filter.status) pageParams.append('status', filter.status);
    if (filter.dateFrom) pageParams.append('dateFrom', filter.dateFrom);
    if (filter.dateTo) pageParams.append('dateTo', filter.dateTo);

    return fetch(`${base}/staff-requests/shift-swap/accepted/${staffId}?${pageParams.toString()}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getBranchShiftSwapRequestsForManagerApi(branchId, startDate, endDate, status = "", pageable = { page: 0, size: 50, sort: ["createdAt,desc"] }) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    const pageParams = buildPageableParams(pageable);
    if (startDate) pageParams.append('startDate', startDate);
    if (endDate) pageParams.append('endDate', endDate);
    if (status) pageParams.append('status', status);
    return fetch(`${base}/staff-requests/shift-swap/branch/${branchId}/manager?${pageParams.toString()}`, {
        method: 'GET',
        headers: getHeaders()
    });
}