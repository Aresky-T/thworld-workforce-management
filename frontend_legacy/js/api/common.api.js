import { buildPageableParams, COMMON_API_BASE, getHeaders } from "../api/index.js";

export function getStaffByIdApi(staffId) {
    return fetch(`${COMMON_API_BASE}/staffs/${staffId}`, {
        method: 'GET',
        headers: getHeaders()
    })
}

export function getStaffByCodeApi(code) {
    return fetch(`${COMMON_API_BASE}/staffs/code/${code}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getAllStaffsWithFilterApi(
    { branchId, code, fullName, email, phone, status, positionId },
    { page, size, sort }
) {
    let url = `${COMMON_API_BASE}/staffs?branchId=${branchId}&${buildPageableParams({ page, size, sort })}`;
    if (code) url += `&code=${encodeURIComponent(code)}`;
    if (fullName) url += `&fullName=${encodeURIComponent(fullName)}`;
    if (email) url += `&email=${encodeURIComponent(email)}`;
    if (phone) url += `&phone=${encodeURIComponent(phone)}`;
    if (status) url += `&status=${encodeURIComponent(status)}`;
    if (positionId) url += `&positionId=${encodeURIComponent(positionId)}`;

    return fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getPositionByIdApi(positionId) {
    return fetch(`${COMMON_API_BASE}/positions/${positionId}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getAllPositionsApi(size) {
    return fetch(`${COMMON_API_BASE}/positions?page=0&size=${size || 1000}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getAllPositionsWithFilterApi({ code, name }, { page, size, sort }) {
    let url = `${COMMON_API_BASE}/positions?${buildPageableParams({ page, size, sort })}`;
    if (code) url += `&code=${encodeURIComponent(code)}`;
    if (name) url += `&name=${encodeURIComponent(name)}`;

    return fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getSkillByIdApi(skillId) {
    return fetch(`${COMMON_API_BASE}/skills/${skillId}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getAllSkillsWithFilterApi({ code, name, status }, { page, size, sort }) {
    let url = `${COMMON_API_BASE}/skills?${buildPageableParams({ page, size, size })}`;
    if (code) url += `&code=${encodeURIComponent(code)}`;
    if (name) url += `&name=${encodeURIComponent(name)}`;
    if (status) url += `&status=${encodeURIComponent(status)}`;

    return fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });;
}

export function getAllZonesWithFilterApi(
    { branchId, code, name, status },
    { page, size, sort = ["createdAt,desc"] }
) {
    let url = `${COMMON_API_BASE}/zones?branchId=${branchId}`;
    if (code) url += `&code=${encodeURIComponent(code)}`;
    if (name) url += `&name=${encodeURIComponent(name)}`;
    if (status) url += `&status=${encodeURIComponent(status)}`;
    url += `&${buildPageableParams({ page, size, sort })}`

    return fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function getAllShiftsWithFilterApi(
    { branchId, code, name, type, status },
    { page, size, sort = ["createdAt,desc"] }
) {
    const pageable = buildPageableParams({ page, size, sort })
    let url = `${COMMON_API_BASE}/shifts?branchId=${branchId}&${pageable}`;
    if (code) url += `&code=${encodeURIComponent(code)}`;
    if (name) url += `&name=${encodeURIComponent(name)}`;
    if (type) url += `&shiftType=${encodeURIComponent(type)}`;
    if (status) url += `&status=${encodeURIComponent(status)}`;

    return fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function createPositionApi({ code, name, description, skills }) {
    return fetch(`${COMMON_API_BASE}/positions`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ code, name, description, skills })
    });
}

export function updatePositionApi(positionId, { name, description, skills }) {
    return fetch(`${COMMON_API_BASE}/positions/${positionId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ name, description, skills })
    });
}

export function deletePositionApi(positionId) {
    return fetch(`${COMMON_API_BASE}/positions/${positionId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function createSkillApi({ code, name, description }) {
    return fetch(`${COMMON_API_BASE}/skills`, {
        method: 'POST',
        headers: {
            ...getHeaders(),
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code, name, description })
    });
}

export function updateSkillApi(skillId, { name, description }) {
    return fetch(`${COMMON_API_BASE}/skills/${skillId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ name, description })
    });
}

export function deleteSkillApi(skillId) {
    return fetch(`${COMMON_API_BASE}/skills/${skillId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function createZoneApi({ code, name, parentId, capacity, description, branchId }) {
    return fetch(`${COMMON_API_BASE}/zones`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ code, name, parentId, capacity, description, branchId })
    });
}

export function getZoneByIdApi(zoneId) {
    return fetch(`${COMMON_API_BASE}/zones/${zoneId}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function updateZoneApi(zoneId, { name, parentId, capacity, description, status, branchId }) {
    return fetch(`${COMMON_API_BASE}/zones/${zoneId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ name, parentId, capacity, description, status, branchId })
    });
}

export function deleteZoneApi(zoneId) {
    return fetch(`${COMMON_API_BASE}/zones/${zoneId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function createShiftApi({ code, name, startTime, endTime, durationHours, shiftType, breakMinutes, colorCode, branchId }) {
    return fetch(`${COMMON_API_BASE}/shifts`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ code, name, startTime, endTime, durationHours, shiftType, breakMinutes, colorCode, branchId })
    });
}

export function getShiftByIdApi(shiftId) {
    return fetch(`${COMMON_API_BASE}/shifts/${shiftId}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function updateShiftApi(shiftId, { name, startTime, endTime, durationHours, shiftType, breakMinutes, colorCode, status, branchId }) {
    return fetch(`${COMMON_API_BASE}/shifts/${shiftId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ name, startTime, endTime, durationHours, shiftType, breakMinutes, colorCode, status, branchId })
    });
}

export function deleteShiftApi(shiftId) {
    return fetch(`${COMMON_API_BASE}/shifts/${shiftId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function createStaffApi({ fullName, fullNameNormalized, email, phone, gender, dateOfBirth, address, positionId, branchId }) {
    return fetch(`${COMMON_API_BASE}/staffs`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ fullName, fullNameNormalized, email, phone, gender, dateOfBirth, address, positionId, branchId })
    });
}

export function updateStaffApi(staffId, { fullName, email, phone, gender, dateOfBirth, address, positionId, status, branchId }) {
    return fetch(`${COMMON_API_BASE}/staffs/${staffId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ fullName, email, phone, gender, dateOfBirth, address, positionId, status, branchId })
    });
}

export function deleteStaffApi(staffId) {
    return fetch(`${COMMON_API_BASE}/staffs/${staffId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}

export function getStaffContractsApi(staffId) {
    return fetch(`${COMMON_API_BASE}/staff-contracts?staffId=${staffId}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function createContractApi({ staffId, contractType, effectiveFrom, effectiveTo, minHoursPerWeek, maxHoursPerWeek }) {
    return fetch(`${COMMON_API_BASE}/staff-contracts`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ staffId, contractType, effectiveFrom, effectiveTo, minHoursPerWeek, maxHoursPerWeek })
    });
}

export function getContractByIdApi(contractId) {
    return fetch(`${COMMON_API_BASE}/staff-contracts/${contractId}`, {
        method: 'GET',
        headers: getHeaders()
    });
}

export function updateContractApi(contractId, { contractType, effectiveFrom, effectiveTo, minHoursPerWeek, maxHoursPerWeek, status }) {
    return fetch(`${COMMON_API_BASE}/staff-contracts/${contractId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ contractType, effectiveFrom, effectiveTo, minHoursPerWeek, maxHoursPerWeek, status })
    });
}

export function deleteContractApi(contractId) {
    return fetch(`${COMMON_API_BASE}/staff-contracts/${contractId}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
}