import { buildPageableParams, getHeaders, SCHEDULE_API_BASE } from "../api/index.js";

// --- JOBS & SOLVER ---
export function saveScheduleJobApi(jobId) {
    return fetch(`${SCHEDULE_API_BASE}/jobs/${jobId}/save`, {
        method: 'POST',
        headers: getHeaders()
    });
}

export function createScheduleJobApi(payload) {
    return fetch(`${SCHEDULE_API_BASE}/jobs`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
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

// --- BRANCH SCHEDULE ASSIGNMENTS ---
export function getBranchScheduleApi(branchId, weekStart, weekEnd) {
    return fetch(`${SCHEDULE_API_BASE}/branch/${branchId}?weekStart=${weekStart}&weekEnd=${weekEnd}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

// --- LEAVE REQUESTS ---
export function getLeaveRequestsApi(branchId, weekStart, weekEnd) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/leave/${branchId}?weekStart=${weekStart}&weekEnd=${weekEnd}`, {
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
export function getDesiredShiftRequestsApi(branchId, weekStart, weekEnd) {
    const base = SCHEDULE_API_BASE.replace('/schedules', '');
    return fetch(`${base}/staff-requests/desired-shift/${branchId}?weekStart=${weekStart}&weekEnd=${weekEnd}`, {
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