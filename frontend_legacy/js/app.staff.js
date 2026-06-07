import { signinApi, signOutApi } from './api/auth.api.js';
import { getStaffByCodeApi, getStaffContractsApi, getAllShiftsWithFilterApi, getAllZonesWithFilterApi } from './api/common.api.js';
import {
    getStaffScheduleApi,
    createLeaveRequestApi,
    deleteLeaveRequestApi,
    createDesiredShiftRequestApi,
    deleteDesiredShiftRequestApi,
    getLeaveRequestsForStaffApi,
    getDesiredShiftsForStaffApi,
    getOpenShiftSwapRequestsApi,
    getShiftSwapRequestsForStaffApi,
    getAcceptedShiftSwapRequestsApi,
    createShiftSwapRequestApi,
    acceptShiftSwapRequestApi,
    cancelShiftSwapRequestApi,
    deleteShiftSwapRequestApi
} from './api/schedule.api.js';

// Application State
let currentStaffId = null;
let currentBranchId = null;
let currentStaffCode = null;
let currentStaffDetails = null;

let currentWeekStart = null; // Date object (Monday)
let swapWeekStart = null; // Date object (Monday) for Shift Swap page
let currentMonthStart = null; // Date object (1st of Month)
let scheduleViewMode = 'week'; // 'week' | 'month'
let shiftsCache = [];
let zonesCache = [];
let weeklyAssignments = [];
let monthlyAssignments = []; // Month assignments cache
let nextWeekAssignments = [];
let allLeaveRequests = [];
let allDesiredShifts = [];
let allShiftSwaps = []; // Shift swaps cache
let allAcceptedShiftSwaps = []; // Accepted shift swaps cache

// Pagination and Filter States
let currentLeavePage = 0;
let currentLeaveSize = 10;
let leaveFilters = {};

let currentDesiredPage = 0;
let currentDesiredSize = 10;
let desiredFilters = {};

let currentShiftSwapPage = 0;
let currentShiftSwapSize = 10;
let shiftSwapFilters = {};

let currentAvailableShiftSwapPage = 0;
let currentAvailableShiftSwapSize = 10;

let currentAcceptedShiftSwapPage = 0;
let currentAcceptedShiftSwapSize = 10;
let acceptedShiftSwapFilters = {};

// Weekly requests for dashboard stats
let weeklyLeaveRequests = [];
let weeklyDesiredShifts = [];

// Actual/Current week stats for dashboard (always containing today, not affected by navigation)
let actualWeekAssignments = [];
let actualWeekLeaveRequests = [];
let actualWeekDesiredShifts = [];

// DOM Elements
const loginOverlay = document.getElementById('loginOverlay');
const appContainer = document.getElementById('appContainer');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');
const toastContainer = document.getElementById('toastContainer');
const paneTitle = document.getElementById('paneTitle');

// Sidebar Tabs
const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');

// Date Navigators (Schedule Tab)
const weekPrevBtn = document.getElementById('weekPrevBtn');
const weekNextBtn = document.getElementById('weekNextBtn');
const weekDisplay = document.getElementById('weekDisplay');
const thisWeekBtn = document.getElementById('thisWeekBtn');
const weekTotalHoursText = document.getElementById('weekTotalHoursText');
const monthTotalHoursText = document.getElementById('monthTotalHoursText');
const weekPlannerContainer = document.getElementById('weekPlannerContainer');

// Modals
const leaveModal = document.getElementById('leaveModal');
const leaveForm = document.getElementById('leaveForm');
const openLeaveModalBtn = document.getElementById('openLeaveModalBtn');
const leaveKindSelect = document.getElementById('leaveKindSelect');
const dailyLeaveFields = document.getElementById('dailyLeaveFields');
const shiftLeaveFields = document.getElementById('shiftLeaveFields');
const leaveShiftCode = document.getElementById('leaveShiftCode');
const leaveShiftDate = document.getElementById('leaveShiftDate');

const desiredModal = document.getElementById('desiredModal');
const desiredForm = document.getElementById('desiredForm');
const openDesiredModalBtn = document.getElementById('openDesiredModalBtn');
const desiredShiftCode = document.getElementById('desiredShiftCode');

// Shift Swap DOM Elements
const shiftSwapModal = document.getElementById('shiftSwapModal');
const shiftSwapForm = document.getElementById('shiftSwapForm');
const openShiftSwapModalBtn = document.getElementById('openShiftSwapModalBtn');
const swapTypeSelect = document.getElementById('swapTypeSelect');
const swapRequesterAssignmentSelect = document.getElementById('swapRequesterAssignmentSelect');
const desiredShiftGroup = document.getElementById('desiredShiftGroup');
const swapDesiredWorkDate = document.getElementById('swapDesiredWorkDate');
const swapDesiredShiftSelect = document.getElementById('swapDesiredShiftSelect');
const swapReason = document.getElementById('swapReason');
const availableShiftSwapsTableBody = document.getElementById('availableShiftSwapsTableBody');
const myShiftSwapsTableBody = document.getElementById('myShiftSwapsTableBody');
const acceptedShiftSwapsTableBody = document.getElementById('acceptedShiftSwapsTableBody');

// Tables and Dashboards
const leaveRequestsTableBody = document.getElementById('leaveRequestsTableBody');
const desiredShiftsTableBody = document.getElementById('desiredShiftsTableBody');
const upcomingShiftsBody = document.getElementById('upcomingShiftsBody');

// Profile DOMs
const profileFullName = document.getElementById('profileFullName');
const profileCode = document.getElementById('profileCode');
const profileEmail = document.getElementById('profileEmail');
const profilePhone = document.getElementById('profilePhone');
const profileGender = document.getElementById('profileGender');
const profileBirthDate = document.getElementById('profileBirthDate');
const profileAddress = document.getElementById('profileAddress');
const profilePosition = document.getElementById('profilePosition');
const profileBranch = document.getElementById('profileBranch');
const contractType = document.getElementById('contractType');
const contractHours = document.getElementById('contractHours');
const contractFrom = document.getElementById('contractFrom');
const contractTo = document.getElementById('contractTo');
const contractStatus = document.getElementById('contractStatus');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initDates();
    checkUserSession();
    setupEventListeners();
});

// Setup date configurations starting with Monday of the current week
function initDates() {
    const today = new Date();
    const currentMonday = new Date(today);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    currentMonday.setDate(diff);
    currentWeekStart = new Date(currentMonday);
    swapWeekStart = new Date(currentMonday);

    currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
}

// Check session tokens and fetch staff details
async function checkUserSession() {
    const token = localStorage.getItem('accessToken');
    const username = localStorage.getItem('username');

    if (token && username) {
        showAppLayout();
        await fetchStaffDetails(username);
    } else {
        showLoginForm();
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

// Show/Hide overlays
function showAppLayout() {
    loginOverlay.classList.add('hidden');
    appContainer.classList.remove('hidden');
}

function showLoginForm() {
    loginOverlay.classList.remove('hidden');
    appContainer.classList.add('hidden');
}

// Login Submit Handler
async function handleLogin(username, password) {
    try {
        const res = await signinApi({ username, password });
        if (res.ok) {
            const response = await res.json();
            // Store tokens and username
            localStorage.setItem('accessToken', response.data);
            localStorage.setItem('username', username);

            showToast('Đăng nhập thành công', 'success');
            showAppLayout();
            await fetchStaffDetails(username);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Đăng nhập thất bại', 'error');
        }
    } catch (err) {
        showToast('Lỗi kết nối khi đăng nhập', 'error');
    }
}

// Logout Handler
async function handleLogout() {
    try {
        await signOutApi();
    } catch (err) {
        console.error('Logout error:', err);
    } finally {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('username');
        localStorage.removeItem('branchId');
        showLoginForm();
        showToast('Đã đăng xuất', 'info');
    }
}

// Fetch staff identity and config details
async function fetchStaffDetails(code) {
    try {
        const res = await getStaffByCodeApi(code);
        if (res.ok) {
            const { data } = await res.json();
            currentStaffDetails = data;
            currentStaffId = data.id;
            currentStaffCode = data.code;
            currentBranchId = data.branch.id;
            localStorage.setItem('branchId', currentBranchId);

            // Populate header user info
            document.getElementById('displayUsername').textContent = data.fullName;
            document.getElementById('displayBranch').textContent = data.branch.name;
            // document.getElementById('branchCodeDisplay').textContent = data.branch.code;

            // Load extra branch parameters
            await fetchShifts();
            await fetchZones();
            await refreshAllData();
        } else {
            showToast('Không thể tải thông tin nhân viên', 'error');
            handleLogout();
        }
    } catch (err) {
        console.error(err);
        showToast('Lỗi tải dữ liệu nhân viên', 'error');
    }
}

// Fetch all branch shifts to cache
async function fetchShifts() {
    try {
        const res = await getAllShiftsWithFilterApi({ branchId: currentBranchId }, { page: 0, size: 100 });
        if (res.ok) {
            const response = await res.json();
            shiftsCache = response.data?.content || [];
            populateShiftSelectors();
        }
    } catch (err) {
        console.error('Shifts loading error:', err);
    }
}

// Fetch all branch zones to cache
async function fetchZones() {
    try {
        const res = await getAllZonesWithFilterApi({ branchId: currentBranchId }, { page: 0, size: 100 });
        if (res.ok) {
            const response = await res.json();
            zonesCache = response.data?.content || [];
        }
    } catch (err) {
        console.error('Shifts loading error:', err);
    }
}

// Populate shifts into form dropdowns
function populateShiftSelectors() {
    // Populate desired shift code dropdown
    desiredShiftCode.innerHTML = '<option value="">-- Chọn ca làm việc --</option>';
    shiftsCache.forEach(shift => {
        const opt = document.createElement('option');
        opt.value = shift.code;
        opt.textContent = `${shift.name} (${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)})`;
        desiredShiftCode.appendChild(opt);
    });

    // Populate shift leave request code dropdown
    leaveShiftCode.innerHTML = '<option value="">-- Chọn ca cần nghỉ --</option>';
    shiftsCache.forEach(shift => {
        const opt = document.createElement('option');
        opt.value = shift.code;
        opt.textContent = `${shift.name} (${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)})`;
        leaveShiftCode.appendChild(opt);
    });

    // Populate filter shift code dropdown (uses UUID for searching)
    const filterDesiredShiftSelect = document.getElementById('filterDesiredShiftCode');
    if (filterDesiredShiftSelect) {
        filterDesiredShiftSelect.innerHTML = '<option value="">All Shifts</option>';
        shiftsCache.forEach(shift => {
            const opt = document.createElement('option');
            opt.value = shift.id;
            opt.textContent = `${shift.code} - ${shift.name}`;
            filterDesiredShiftSelect.appendChild(opt);
        });
    }
}

// Refresh all sections data based on active filters
async function refreshAllData() {
    if (!currentBranchId || !currentWeekStart) return;

    const startStr = formatYMD(currentWeekStart);
    const end = new Date(currentWeekStart);
    end.setDate(currentWeekStart.getDate() + 6);
    const endStr = formatYMD(end);

    // Actual current week range (containing today) for dashboard stats
    const actualRange = getActualCurrentWeekRange();

    // Fetch list in parallel
    const promises = [
        fetchMySchedule(startStr, endStr),
        fetchActualWeekSchedule(actualRange.startStr, actualRange.endStr),
        fetchNextWeekSchedule(),
        fetchMyLeaveRequests(startStr, endStr),
        fetchActualWeekLeaveRequests(actualRange.startStr, actualRange.endStr),
        fetchMyDesiredShifts(startStr, endStr),
        fetchActualWeekDesiredShifts(actualRange.startStr, actualRange.endStr),
        fetchMyContracts(),
        fetchLeaveRequests(0),
        fetchDesiredShifts(0),
        fetchOpenShiftSwaps(0),
        fetchMyShiftSwaps(0),
        fetchAcceptedShiftSwaps(0)
    ];

    if (scheduleViewMode === 'month') {
        promises.push(fetchMonthSchedule());
    }

    await Promise.all(promises);

    updateNavigatorDisplay();
    updateSwapNavigatorDisplay();
    updateDashboardStats();

    if (scheduleViewMode === 'week') {
        renderSchedulePlanner();
    } else {
        renderMonthPlanner();
    }
}

// Fetch personal weekly schedule
async function fetchMySchedule(startStr, endStr) {
    try {
        const res = await getStaffScheduleApi(currentStaffId, startStr, endStr);
        if (res.ok) {
            const response = await res.json();
            weeklyAssignments = response.data?.assignments || [];
        } else {
            weeklyAssignments = [];
        }
    } catch (err) {
        console.error(err);
        weeklyAssignments = [];
    }
}

// Fetch personal schedule for next week (always Monday to Sunday of next week)
async function fetchNextWeekSchedule() {
    try {
        const today = new Date();
        const nextMonday = new Date(today);
        const day = today.getDay();
        const diff = today.getDate() - day + (day === 0 ? -6 : 1) + 7;
        nextMonday.setDate(diff);

        const nextSunday = new Date(nextMonday);
        nextSunday.setDate(nextMonday.getDate() + 6);

        const startStr = formatYMD(nextMonday);
        const endStr = formatYMD(nextSunday);

        const res = await getStaffScheduleApi(currentStaffId, startStr, endStr);
        if (res.ok) {
            const response = await res.json();
            nextWeekAssignments = response.data?.assignments || [];
        } else {
            nextWeekAssignments = [];
        }
    } catch (err) {
        console.error("Error fetching next week schedule:", err);
        nextWeekAssignments = [];
    }
}

// Fetch personal leave requests for the selected week (for dashboard stats)
async function fetchMyLeaveRequests(startStr, endStr) {
    try {
        const res = await getLeaveRequestsForStaffApi(currentStaffId, { leaveStart: startStr, leaveEnd: endStr }, { page: 0, size: 100 });
        if (res.ok) {
            const response = await res.json();
            weeklyLeaveRequests = response.data?.content || [];
        } else {
            weeklyLeaveRequests = [];
        }
    } catch (err) {
        console.error(err);
        weeklyLeaveRequests = [];
    }
}

// Fetch personal desired shifts for the selected week (for dashboard stats)
async function fetchMyDesiredShifts(startStr, endStr) {
    try {
        const res = await getDesiredShiftsForStaffApi(currentStaffId, { workDateFrom: startStr, workDateTo: endStr }, { page: 0, size: 100 });
        if (res.ok) {
            const response = await res.json();
            weeklyDesiredShifts = response.data?.content || [];
        } else {
            weeklyDesiredShifts = [];
        }
    } catch (err) {
        console.error(err);
        weeklyDesiredShifts = [];
    }
}

// Fetch personal weekly schedule for the actual current week (always containing today)
async function fetchActualWeekSchedule(startStr, endStr) {
    try {
        const res = await getStaffScheduleApi(currentStaffId, startStr, endStr);
        if (res.ok) {
            const response = await res.json();
            actualWeekAssignments = response.data?.assignments || [];
        } else {
            actualWeekAssignments = [];
        }
    } catch (err) {
        console.error(err);
        actualWeekAssignments = [];
    }
}

// Fetch personal leave requests for the actual current week (for dashboard stats)
async function fetchActualWeekLeaveRequests(startStr, endStr) {
    try {
        const res = await getLeaveRequestsForStaffApi(currentStaffId, { leaveStart: startStr, leaveEnd: endStr }, { page: 0, size: 100 });
        if (res.ok) {
            const response = await res.json();
            actualWeekLeaveRequests = response.data?.content || [];
        } else {
            actualWeekLeaveRequests = [];
        }
    } catch (err) {
        console.error(err);
        actualWeekLeaveRequests = [];
    }
}

// Fetch personal desired shifts for the actual current week (for dashboard stats)
async function fetchActualWeekDesiredShifts(startStr, endStr) {
    try {
        const res = await getDesiredShiftsForStaffApi(currentStaffId, { workDateFrom: startStr, workDateTo: endStr }, { page: 0, size: 100 });
        if (res.ok) {
            const response = await res.json();
            actualWeekDesiredShifts = response.data?.content || [];
        } else {
            actualWeekDesiredShifts = [];
        }
    } catch (err) {
        console.error(err);
        actualWeekDesiredShifts = [];
    }
}

// Fetch paginated leave requests with active filters
async function fetchLeaveRequests(page = 0) {
    currentLeavePage = page;
    try {
        const res = await getLeaveRequestsForStaffApi(
            currentStaffId,
            leaveFilters,
            { page: currentLeavePage, size: currentLeaveSize, sort: ["createdAt,desc"] }
        );
        if (res.ok) {
            const response = await res.json();
            allLeaveRequests = response.data?.content || [];
            renderLeaveTable();
            renderStandardPagination(
                'leavePagination',
                response.data,
                (p) => fetchLeaveRequests(p),
                (s) => { currentLeaveSize = s; fetchLeaveRequests(0); },
                'requests'
            );
        } else {
            allLeaveRequests = [];
            renderLeaveTable();
        }
    } catch (err) {
        console.error('Error fetching leave requests:', err);
        allLeaveRequests = [];
        renderLeaveTable();
    }
}

// Fetch paginated desired shifts with active filters
async function fetchDesiredShifts(page = 0) {
    currentDesiredPage = page;
    try {
        const res = await getDesiredShiftsForStaffApi(
            currentStaffId,
            desiredFilters,
            { page: currentDesiredPage, size: currentDesiredSize, sort: ["createdAt,desc"] }
        );
        if (res.ok) {
            const response = await res.json();
            allDesiredShifts = response.data?.content || [];
            renderDesiredTable();
            renderStandardPagination(
                'desiredPagination',
                response.data,
                (p) => fetchDesiredShifts(p),
                (s) => { currentDesiredSize = s; fetchDesiredShifts(0); },
                'shifts'
            );
        } else {
            allDesiredShifts = [];
            renderDesiredTable();
        }
    } catch (err) {
        console.error('Error fetching desired shifts:', err);
        allDesiredShifts = [];
        renderDesiredTable();
    }
}

// Helpers to refresh a single category of requests along with dashboard stats
async function refreshLeaveData(page = currentLeavePage) {
    const startStr = formatYMD(currentWeekStart);
    const end = new Date(currentWeekStart);
    end.setDate(currentWeekStart.getDate() + 6);
    const endStr = formatYMD(end);

    const actualRange = getActualCurrentWeekRange();

    await Promise.all([
        fetchMyLeaveRequests(startStr, endStr),
        fetchActualWeekLeaveRequests(actualRange.startStr, actualRange.endStr),
        fetchLeaveRequests(page)
    ]);
    updateDashboardStats();
}

async function refreshDesiredData(page = currentDesiredPage) {
    const startStr = formatYMD(currentWeekStart);
    const end = new Date(currentWeekStart);
    end.setDate(currentWeekStart.getDate() + 6);
    const endStr = formatYMD(end);

    const actualRange = getActualCurrentWeekRange();

    await Promise.all([
        fetchMyDesiredShifts(startStr, endStr),
        fetchActualWeekDesiredShifts(actualRange.startStr, actualRange.endStr),
        fetchDesiredShifts(page)
    ]);
    updateDashboardStats();
}

// Render Standard Pagination (shared UI component logic)
function renderStandardPagination(containerId, pageData, onPageChange, onSizeChange, resourceName) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    const { totalPages, number, totalElements, size } = pageData;
    if (totalElements === 0) return;
    const navGroup = document.createElement('div');
    navGroup.className = 'pagination-nav';
    const createBtn = (text, disabled, onClick) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'page-btn'; btn.innerHTML = text; btn.disabled = disabled; btn.onclick = onClick;
        return btn;
    };
    navGroup.appendChild(createBtn('<<', number === 0, () => onPageChange(0)));
    navGroup.appendChild(createBtn('<', number === 0, () => onPageChange(number - 1)));
    const info = document.createElement('span');
    info.className = 'page-info';
    info.textContent = `Page ${number + 1} of ${totalPages || 1} (${totalElements} ${resourceName})`;
    navGroup.appendChild(info);
    navGroup.appendChild(createBtn('>', number >= (totalPages - 1) || totalPages === 0, () => onPageChange(number + 1)));
    navGroup.appendChild(createBtn('>>', number >= (totalPages - 1) || totalPages === 0, () => onPageChange(totalPages - 1)));
    container.appendChild(navGroup);
    const sizeGroup = document.createElement('div');
    sizeGroup.className = 'pagination-size';
    sizeGroup.innerHTML = `<label>Items per page:</label>`;
    const select = document.createElement('select');
    select.className = 'form-control size-select';
    [5, 10, 20, 50, 100].forEach(s => {
        const opt = document.createElement('option');
        opt.value = s; opt.textContent = s;
        if (s === size) opt.selected = true;
        select.appendChild(opt);
    });
    select.onchange = (e) => onSizeChange(parseInt(e.target.value));
    sizeGroup.appendChild(select);
    container.appendChild(sizeGroup);
}

// Fetch staff contracts
async function fetchMyContracts() {
    try {
        const res = await getStaffContractsApi(currentStaffId);
        if (res.ok) {
            const response = await res.json();
            const contracts = response.data.content || [];
            renderProfile(contracts);
        }
    } catch (err) {
        console.error(err);
    }
}

// Update Dashboard Statistics Cards
function updateDashboardStats() {
    // 1. Weekly Shifts & Hours count (Navigated week for My Schedule planner page)
    let navigatedTotalHours = 0;
    weeklyAssignments.forEach(assign => {
        const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
        if (shiftObj) {
            let duration = shiftObj.durationHours || 8;
            navigatedTotalHours += duration;
        } else if (assign.actualStart && assign.actualEnd) {
            const [h1, m1] = assign.actualStart.split(':').map(Number);
            const [h2, m2] = assign.actualEnd.split(':').map(Number);
            let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
            if (diff < 0) diff += 24 * 60; // wrap day
            navigatedTotalHours += diff / 60;
        }
    });
    weekTotalHoursText.textContent = `Tổng ${navigatedTotalHours} giờ/tuần`;

    // 2. Dashboard Shifts & Hours count (Actual Current Week containing today)
    let actualTotalHours = 0;
    let actualShiftsCount = actualWeekAssignments.length;

    actualWeekAssignments.forEach(assign => {
        const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
        if (shiftObj) {
            // Find duration hours
            let duration = shiftObj.durationHours || 8;
            actualTotalHours += duration;
        } else if (assign.actualStart && assign.actualEnd) {
            const [h1, m1] = assign.actualStart.split(':').map(Number);
            const [h2, m2] = assign.actualEnd.split(':').map(Number);
            let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
            if (diff < 0) diff += 24 * 60; // wrap day
            actualTotalHours += diff / 60;
        }
    });

    document.getElementById('dashTotalHours').textContent = `${actualTotalHours}h`;
    document.getElementById('dashShiftsCount').textContent = actualShiftsCount;

    // 3. Leave Request Statistics (Dashboard - Actual Current Week)
    const leaveApproved = actualWeekLeaveRequests.filter(r => r.status === 'A').length;
    const leavePending = actualWeekLeaveRequests.filter(r => r.status === 'N').length;
    document.getElementById('dashLeaveRequests').textContent = `${leaveApproved + leavePending} (${leavePending} chờ duyệt)`;

    // Update leave progress bar
    const leaveTotal = actualWeekLeaveRequests.length;
    document.getElementById('leaveSummaryText').textContent = `${leaveTotal} tổng cộng`;
    document.getElementById('leaveApprovedCount').textContent = `${leaveApproved} Đã duyệt`;
    document.getElementById('leavePendingCount').textContent = `${leavePending} Chờ duyệt`;

    const leaveApprovedPct = leaveTotal > 0 ? (leaveApproved / leaveTotal) * 100 : 0;
    const leavePendingPct = leaveTotal > 0 ? (leavePending / leaveTotal) * 100 : 0;
    document.getElementById('leaveApprovedBar').style.width = `${leaveApprovedPct}%`;
    document.getElementById('leavePendingBar').style.width = `${leavePendingPct}%`;

    // 4. Desired Shift Statistics (Dashboard - Actual Current Week)
    const desiredApproved = actualWeekDesiredShifts.filter(r => r.approveStatus === 'A').length;
    const desiredPending = actualWeekDesiredShifts.filter(r => r.approveStatus === 'N').length;
    document.getElementById('dashDesiredShifts').textContent = `${desiredApproved + desiredPending} (${desiredPending} chờ duyệt)`;

    // Update desired progress bar
    const desiredTotal = actualWeekDesiredShifts.length;
    document.getElementById('desiredSummaryText').textContent = `${desiredTotal} tổng cộng`;
    document.getElementById('desiredApprovedCount').textContent = `${desiredApproved} Đã duyệt`;
    document.getElementById('desiredPendingCount').textContent = `${desiredPending} Chờ duyệt`;

    const desiredApprovedPct = desiredTotal > 0 ? (desiredApproved / desiredTotal) * 100 : 0;
    const desiredPendingPct = desiredTotal > 0 ? (desiredPending / desiredTotal) * 100 : 0;
    document.getElementById('desiredApprovedBar').style.width = `${desiredApprovedPct}%`;
    document.getElementById('desiredPendingBar').style.width = `${desiredPendingPct}%`;

    // 4. Next Week Shifts Table
    const today = new Date();
    const nextMonday = new Date(today);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1) + 7;
    nextMonday.setDate(diff);

    const nextSunday = new Date(nextMonday);
    nextSunday.setDate(nextMonday.getDate() + 6);

    const startStr = formatDateVi(formatYMD(nextMonday));
    const endStr = formatDateVi(formatYMD(nextSunday));
    const nextWeekDatesEl = document.getElementById('nextWeekShiftsDates');
    if (nextWeekDatesEl) {
        nextWeekDatesEl.textContent = `(${startStr} - ${endStr})`;
    }

    upcomingShiftsBody.innerHTML = '';
    if (nextWeekAssignments.length === 0) {
        upcomingShiftsBody.innerHTML = '<tr><td colspan="4" class="empty-state">Không có ca làm việc nào được phân công tuần sau.</td></tr>';
    } else {
        // Sort assignments by workDate
        const sortedAssignments = [...nextWeekAssignments].sort((a, b) => new Date(a.workDate) - new Date(b.workDate));
        sortedAssignments.forEach(assign => {
            const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
            const shiftCode = shiftObj ? shiftObj.code : 'UNKNOWN';
            const shiftName = shiftObj ? shiftObj.name : 'Unknown Shift';
            const timeRange = shiftObj ? `${shiftObj.startTime.slice(0, 5)} - ${shiftObj.endTime.slice(0, 5)}` : `${assign.actualStart?.slice(0, 5)} - ${assign.actualEnd?.slice(0, 5)}`;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${formatDateVi(assign.workDate)}</strong></td>
                <td><span class="badge" style="background: ${shiftObj?.colorCode || 'var(--primary)'}; font-size: 0.8rem;">${shiftCode} - ${shiftName}</span></td>
                <td>${timeRange}</td>
                <td><span style="color: var(--text-muted); font-size: 0.85rem;"><i data-lucide="map-pin" class="icon-xs inline-icon"></i> ${assign.notes || 'Chung'}</span></td>
            `;
            upcomingShiftsBody.appendChild(tr);
        });
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

// Render Weekly Planner Grid
function renderSchedulePlanner() {
    weekPlannerContainer.innerHTML = '';

    // Days array
    const dayNames = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];

    const monday = new Date(currentWeekStart);
    const todayStr = formatYMD(new Date());

    // Check if the current week being viewed is in the future
    const today = new Date();
    const thisMonday = new Date(today);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    thisMonday.setDate(diff);
    thisMonday.setHours(0, 0, 0, 0);

    const checkWeekStart = new Date(currentWeekStart);
    checkWeekStart.setHours(0, 0, 0, 0);

    const isFutureWeek = checkWeekStart > thisMonday;

    for (let i = 0; i < 7; i++) {
        const currentDay = new Date(monday);
        currentDay.setDate(monday.getDate() + i);
        const dayStr = formatYMD(currentDay);

        // Find assignments for this day
        const dayAssignments = weeklyAssignments.filter(a => a.workDate === dayStr);

        const col = document.createElement('div');
        col.className = `planner-day-col${dayStr === todayStr ? ' today' : ''}`;

        let assignmentsHtml = '';
        if (dayAssignments.length === 0) {
            if (isFutureWeek) {
                assignmentsHtml = `<div class="planner-no-shift">Chưa có lịch</div>`;
            } else {
                assignmentsHtml = `<div class="planner-no-shift">Không có</div>`;
            }
        } else {
            dayAssignments.forEach(assign => {
                const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
                const shiftCode = shiftObj ? shiftObj.code : 'UNKNOWN';
                const shiftName = shiftObj ? shiftObj.name : 'Unknown Shift';

                const zoneObj = assign.zoneId ? zonesCache.find(z => z.id === assign.zoneId) : null;
                const zoneName = zoneObj ? zoneObj.name : null;

                const timeRange = shiftObj ? `${shiftObj.startTime.slice(0, 5)} - ${shiftObj.endTime.slice(0, 5)}` : 'N/A';
                const colorCode = shiftObj?.colorCode || '#4F46E5';

                let zoneHtml = '';
                if (zoneName) {
                    zoneHtml = `
                        <div class="planner-shift-zone">
                            <i data-lucide="map-pin" class="icon-xs" style="width: 12px; height: 12px;"></i>
                            <span>${zoneName}</span>
                        </div>
                    `;
                }

                assignmentsHtml += `
                    <div class="planner-shift-card" style="background: rgba(255, 255, 255, 0.03); border-left: 4px solid ${colorCode}; border-right: 1px solid var(--surface-border); border-top: 1px solid var(--surface-border); border-bottom: 1px solid var(--surface-border);">
                        <div class="planner-shift-title" style="color: ${colorCode};">${shiftCode} - ${shiftName}</div>
                        <div class="planner-shift-time">
                            <i data-lucide="clock" class="icon-xs" style="width: 12px; height: 12px;"></i>
                            <span>${timeRange}</span>
                        </div>
                        ${zoneHtml}
                    </div>
                `;
            });
        }

        col.innerHTML = `
            <div class="planner-day-header">
                <div class="planner-day-name">${dayNames[i]}</div>
                <div class="planner-day-date">${currentDay.getDate()}/${currentDay.getMonth() + 1}</div>
            </div>
            ${assignmentsHtml}
        `;
        weekPlannerContainer.appendChild(col);
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

// Render Leave Requests Table
function renderLeaveTable() {
    leaveRequestsTableBody.innerHTML = '';
    if (!allLeaveRequests || allLeaveRequests.length === 0) {
        leaveRequestsTableBody.innerHTML = `<tr><td colspan="9" class="empty-state" style="text-align: center; padding: 24px; color: #64748b; font-weight: 500;">Không có yêu cầu nghỉ phép nào.</td></tr>`;
        return;
    }

    allLeaveRequests.forEach(req => {
        const tr = document.createElement('tr');

        // Leave Kind
        const tdKind = document.createElement('td');
        tdKind.innerHTML = renderLeaveKind(req.leaveKind);
        tr.appendChild(tdKind);

        // Leave Type
        const tdType = document.createElement('td');
        tdType.innerHTML = renderLeaveType(req.leaveType);
        tr.appendChild(tdType);

        // Start Date
        const tdStart = document.createElement('td');
        tdStart.textContent = req.startDate || '-';
        tr.appendChild(tdStart);

        // End Date
        const tdEnd = document.createElement('td');
        tdEnd.textContent = req.endDate || '-';
        tr.appendChild(tdEnd);

        // Shift Date
        const tdShiftDate = document.createElement('td');
        tdShiftDate.textContent = req.shiftDate || '-';
        tr.appendChild(tdShiftDate);

        // Shift Info
        const tdShiftInfo = document.createElement('td');
        const shift = shiftsCache.find(sh => sh.id === req.shiftId || sh.code === req.shiftCode);
        if (shift) {
            // const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
            tdShiftInfo.textContent = shift.name || '-';
        } else {
            tdShiftInfo.textContent = req.shiftCode || '-';
        }
        tr.appendChild(tdShiftInfo);

        // Reason
        const tdReason = document.createElement('td');
        tdReason.textContent = req.reason || '-';
        tdReason.style.maxWidth = '150px';
        tdReason.style.overflow = 'hidden';
        tdReason.style.textOverflow = 'ellipsis';
        tdReason.style.whiteSpace = 'nowrap';
        tr.appendChild(tdReason);

        // Status
        const tdStatus = document.createElement('td');
        tdStatus.innerHTML = renderApproveStatus(req.status);
        tr.appendChild(tdStatus);

        // Actions
        const tdAction = document.createElement('td');
        // tdAction.className = 'cell-actions';

        const btnDetails = document.createElement('button');
        btnDetails.className = 'btn btn-outline btn-sm';
        btnDetails.textContent = 'Chi tiết';
        btnDetails.addEventListener('click', () => {
            openLeaveRequestDetailModal(req);
        });
        tdAction.appendChild(btnDetails);

        if (req.status === 'PENDING') {
            const btnCancel = document.createElement('button');
            btnCancel.className = 'btn btn-danger btn-sm';
            btnCancel.textContent = 'Hủy';
            btnCancel.addEventListener('click', () => {
                handleDeleteLeaveRequest(req.id);
            });
            tdAction.appendChild(btnCancel);
        }

        tr.appendChild(tdAction);
        leaveRequestsTableBody.appendChild(tr);
    });
}

// Render Desired Shifts Table
function renderDesiredTable() {
    desiredShiftsTableBody.innerHTML = '';
    if (!allDesiredShifts || allDesiredShifts.length === 0) {
        desiredShiftsTableBody.innerHTML = '<tr><td colspan="5" class="empty-state" style="text-align: center; padding: 24px; color: #64748b; font-weight: 500;">Không có ca mong muốn nào đăng ký.</td></tr>';
        return;
    }

    allDesiredShifts.forEach(req => {
        const tr = document.createElement('tr');

        // Desired Shift
        const tdShift = document.createElement('td');
        const shiftObj = shiftsCache.find(s => s.code === req.shiftCode || s.id === req.shiftId);
        if (shiftObj) {
            const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
            tdShift.textContent = shiftObj.name || "-"
            // ? `${shiftObj.name} (${formatTime(shiftObj.startTime)}-${formatTime(shiftObj.endTime)})` : `${formatTime(shiftObj.startTime)}-${formatTime(shiftObj.endTime)}`;
        } else {
            tdShift.textContent = req.shiftCode || '-';
        }
        tr.appendChild(tdShift);

        // Work Date
        const tdWorkDate = document.createElement('td');
        tdWorkDate.textContent = req.workDate || '-';
        tr.appendChild(tdWorkDate);

        // Reason
        const tdReason = document.createElement('td');
        tdReason.textContent = req.reason || '-';
        tdReason.style.maxWidth = '150px';
        tdReason.style.overflow = 'hidden';
        tdReason.style.textOverflow = 'ellipsis';
        tdReason.style.whiteSpace = 'nowrap';
        tr.appendChild(tdReason);

        // Status
        const tdStatus = document.createElement('td');
        tdStatus.innerHTML = renderApproveStatus(req.approveStatus);
        tr.appendChild(tdStatus);

        // Actions
        const tdAction = document.createElement('td');
        tdAction.className = 'cell-actions';

        const btnDetails = document.createElement('button');
        btnDetails.className = 'btn btn-outline btn-sm';
        btnDetails.textContent = 'Chi tiết';
        btnDetails.addEventListener('click', () => {
            openDesiredRequestDetailModal(req);
        });
        tdAction.appendChild(btnDetails);

        if (req.approveStatus === 'PENDING') {
            const btnCancel = document.createElement('button');
            btnCancel.className = 'btn btn-danger btn-sm';
            btnCancel.textContent = 'Hủy';
            btnCancel.addEventListener('click', () => {
                handleDeleteDesiredShift(req.id);
            });
            tdAction.appendChild(btnCancel);
        }

        tr.appendChild(tdAction);
        desiredShiftsTableBody.appendChild(tr);
    });
}

// Render Profile and contract details
function renderProfile(contracts) {
    if (!currentStaffDetails) return;
    const s = currentStaffDetails;

    profileFullName.textContent = s.fullName || 'N/A';
    profileCode.textContent = s.code || 'N/A';
    profileEmail.textContent = s.email || 'N/A';
    profilePhone.textContent = s.phone || 'N/A';
    profileGender.textContent = s.gender === 'M' ? 'Nam' : (s.gender === 'F' ? 'Nữ' : 'Khác');
    profileBirthDate.textContent = formatDateVi(s.dateOfBirth);
    profileAddress.textContent = s.address || 'N/A';
    profilePosition.textContent = s.position ? s.position.name : 'N/A';
    profileBranch.textContent = s.branch ? s.branch.name : 'N/A';

    // Active Contract
    const activeContract = contracts.find(c => c.status === 'A');
    if (activeContract) {
        contractType.textContent = activeContract.contractType === 'FULL_TIME' ? 'Toàn thời gian (Full-time)' : 'Bán thời gian (Part-time)';
        contractHours.textContent = `${activeContract.minHoursPerWeek}h - ${activeContract.maxHoursPerWeek}h / tuần`;
        contractFrom.textContent = formatDateVi(activeContract.effectiveFrom);
        contractTo.textContent = activeContract.effectiveTo ? formatDateVi(activeContract.effectiveTo) : 'Vô thời hạn';
        contractStatus.innerHTML = `<span class="badge badge-success">Đang hiệu lực</span>`;
    } else {
        contractType.textContent = 'N/A';
        contractHours.textContent = 'N/A';
        contractFrom.textContent = 'N/A';
        contractTo.textContent = 'N/A';
        contractStatus.innerHTML = `<span class="badge badge-secondary">Không có hợp đồng active</span>`;
    }
}

// Event Listeners setup
function setupEventListeners() {
    // Login Submit
    loginForm.onsubmit = async (e) => {
        e.preventDefault();
        const u = document.getElementById('loginUsername').value;
        const p = document.getElementById('loginPassword').value;
        await handleLogin(u, p);
    };

    // Logout Action
    logoutBtn.onclick = handleLogout;

    // Sidebar navigation
    tabButtons.forEach(btn => {
        btn.onclick = () => {
            const targetPaneId = btn.getAttribute('data-tab');
            tabButtons.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(targetPaneId).classList.add('active');

            // Update title
            const tabTitleMap = {
                'dashboardTab': 'Bảng điều khiển',
                'scheduleTab': 'Lịch làm việc cá nhân',
                'leaveTab': 'Yêu cầu nghỉ phép',
                'desiredTab': 'Ca làm việc mong muốn',
                'shiftSwapTab': 'Đổi ca & nhường ca',
                'profileTab': 'Hồ sơ của tôi'
            };
            paneTitle.textContent = tabTitleMap[targetPaneId] || 'Staff Portal';
        };
    });

    // Date navigation actions (handles both Week and Month view)
    weekPrevBtn.onclick = async () => {
        if (scheduleViewMode === 'week') {
            currentWeekStart.setDate(currentWeekStart.getDate() - 7);
        } else {
            currentMonthStart.setMonth(currentMonthStart.getMonth() - 1);
        }
        await refreshAllData();
    };

    weekNextBtn.onclick = async () => {
        if (scheduleViewMode === 'week') {
            currentWeekStart.setDate(currentWeekStart.getDate() + 7);
        } else {
            currentMonthStart.setMonth(currentMonthStart.getMonth() + 1);
        }
        await refreshAllData();
    };

    thisWeekBtn.onclick = async () => {
        initDates();
        await refreshAllData();
    };

    // Swap Week Navigator actions
    const swapWeekPrevBtn = document.getElementById('swapWeekPrevBtn');
    if (swapWeekPrevBtn) {
        swapWeekPrevBtn.onclick = async () => {
            if (swapWeekStart) {
                swapWeekStart.setDate(swapWeekStart.getDate() - 7);
                await refreshShiftSwapData();
            }
        };
    }

    const swapWeekNextBtn = document.getElementById('swapWeekNextBtn');
    if (swapWeekNextBtn) {
        swapWeekNextBtn.onclick = async () => {
            if (swapWeekStart) {
                swapWeekStart.setDate(swapWeekStart.getDate() + 7);
                await refreshShiftSwapData();
            }
        };
    }

    const swapThisWeekBtn = document.getElementById('swapThisWeekBtn');
    if (swapThisWeekBtn) {
        swapThisWeekBtn.onclick = async () => {
            const today = new Date();
            const currentMonday = new Date(today);
            const day = today.getDay();
            const diff = today.getDate() - day + (day === 0 ? -6 : 1);
            currentMonday.setDate(diff);
            swapWeekStart = new Date(currentMonday);
            await refreshShiftSwapData();
        };
    }

    // View Mode Switch Listener
    document.querySelectorAll('input[name="scheduleViewMode"]').forEach(radio => {
        radio.addEventListener('change', async (e) => {
            scheduleViewMode = e.target.value;
            const weekPlanner = document.getElementById('weekPlannerContainer');
            const monthPlanner = document.getElementById('monthPlannerContainer');

            switch (scheduleViewMode) {
                case 'week':
                    weekPlanner.style.display = '';
                    monthPlanner.style.display = 'none';
                    thisWeekBtn.textContent = 'This Week';
                    await refreshAllData();
                    break;
                case 'month':
                    weekPlanner.style.display = 'none';
                    monthPlanner.style.display = '';
                    thisWeekBtn.textContent = 'This Month';
                    await refreshAllData();
                    break;
                default:
                    showToast('Chế độ xem chưa khả dụng!', 'error');
            }
        });
    });

    // Modals visibility toggles
    openLeaveModalBtn.onclick = () => {
        leaveForm.reset();
        toggleLeaveFields();
        leaveModal.classList.add('show');
    };

    openDesiredModalBtn.onclick = () => {
        desiredForm.reset();
        desiredModal.classList.add('show');
    };

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.modal-overlay').forEach(modal => {
                modal.classList.remove('show');
            });
        };
    });

    // Toggle fields based on Leave scope (DAILY / SHIFT)
    leaveKindSelect.onchange = () => {
        toggleLeaveFields();
    };

    // Handle Leave Request Submission
    leaveForm.onsubmit = async (e) => {
        e.preventDefault();
        const payload = {
            leaveType: document.getElementById('leaveTypeSelect').value,
            leaveKind: leaveKindSelect.value,
            reason: document.getElementById('leaveReason').value
        };

        if (payload.leaveKind === 'DAILY') {
            payload.startDate = document.getElementById('leaveStartDate').value;
            payload.endDate = document.getElementById('leaveEndDate').value;
            if (!payload.startDate || !payload.endDate) {
                showToast('Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc', 'warning');
                return;
            }
        } else {
            payload.shiftDate = leaveShiftDate.value;
            payload.shiftCode = leaveShiftCode.value;
            if (!payload.shiftDate || !payload.shiftCode) {
                showToast('Vui lòng chọn ngày và ca cần nghỉ', 'warning');
                return;
            }
        }

        try {
            const res = await createLeaveRequestApi(payload);
            if (res.ok) {
                showToast('Tạo yêu cầu nghỉ phép thành công', 'success');
                leaveModal.classList.remove('show');
                await refreshLeaveData(0);
            } else {
                const response = await res.json();
                showToast(response.error?.message || 'Không thể tạo yêu cầu nghỉ phép', 'error');
            }
        } catch (err) {
            showToast('Lỗi gửi yêu cầu nghỉ phép', 'error');
        }
    };

    // Handle Desired Shift Preference Submission
    desiredForm.onsubmit = async (e) => {
        e.preventDefault();
        const payload = {
            workDate: document.getElementById('desiredWorkDate').value,
            shiftCode: desiredShiftCode.value,
            reason: document.getElementById('desiredReason').value
        };

        try {
            const res = await createDesiredShiftRequestApi(payload);
            if (res.ok) {
                showToast('Đăng ký ca làm việc mong muốn thành công', 'success');
                desiredModal.classList.remove('show');
                await refreshDesiredData(0);
            } else {
                const response = await res.json();
                showToast(response.error?.message || 'Không thể đăng ký ca làm việc', 'error');
            }
        } catch (err) {
            showToast('Lỗi gửi đăng ký ca làm việc', 'error');
        }
    };

    // Leave Search Action
    const leaveSearchBtn = document.getElementById('leaveSearchBtn');
    if (leaveSearchBtn) {
        leaveSearchBtn.onclick = () => {
            leaveFilters = {
                leaveType: document.getElementById('filterLeaveType').value,
                leaveKind: document.getElementById('filterLeaveKind').value,
                leaveStart: document.getElementById('filterLeaveStart').value,
                leaveEnd: document.getElementById('filterLeaveEnd').value
            };
            fetchLeaveRequests(0);
        };
    }

    // Desired Shift Search Action
    const desiredSearchBtn = document.getElementById('desiredSearchBtn');
    if (desiredSearchBtn) {
        desiredSearchBtn.onclick = () => {
            desiredFilters = {
                shiftId: document.getElementById('filterDesiredShiftCode').value,
                workDateFrom: document.getElementById('filterDesiredWorkDateFrom').value,
                workDateTo: document.getElementById('filterDesiredWorkDateTo').value,
                approveStatus: document.getElementById('filterDesiredStatus').value
            };
            fetchDesiredShifts(0);
        };
    }

    // Shift Swap Event Listeners
    if (openShiftSwapModalBtn) {
        openShiftSwapModalBtn.onclick = () => {
            // Check if the viewed week is in the past
            const getMondayOfDate = (date) => {
                const d = new Date(date);
                d.setHours(0, 0, 0, 0);
                const day = d.getDay();
                const diff = d.getDate() - day + (day === 0 ? -6 : 1);
                const monday = new Date(d);
                monday.setDate(diff);
                monday.setHours(0, 0, 0, 0);
                return monday;
            };
            const today = new Date();
            const currentMondayOfToday = getMondayOfDate(today);
            const viewedMonday = getMondayOfDate(swapWeekStart);
            if (viewedMonday.getTime() < currentMondayOfToday.getTime()) {
                showToast('Không thể tạo yêu cầu đổi/nhường ca cho các tuần trong quá khứ!', 'warning');
                return;
            }

            shiftSwapForm.reset();
            desiredShiftGroup.style.display = 'none';
            swapDesiredWorkDate.removeAttribute('required');
            swapDesiredShiftSelect.removeAttribute('required');
            shiftSwapModal.classList.add('show');
            loadMyShiftsForSwap();
            populateDesiredShiftDropdown();
        };
    }

    if (swapTypeSelect) {
        swapTypeSelect.onchange = () => {
            if (swapTypeSelect.value === 'SWAP') {
                desiredShiftGroup.style.display = 'block';
                swapDesiredWorkDate.setAttribute('required', 'required');
                swapDesiredShiftSelect.setAttribute('required', 'required');
            } else {
                desiredShiftGroup.style.display = 'none';
                swapDesiredWorkDate.removeAttribute('required');
                swapDesiredShiftSelect.removeAttribute('required');
            }
        };
    }

    if (shiftSwapForm) {
        shiftSwapForm.onsubmit = async (e) => {
            e.preventDefault();
            const swapType = swapTypeSelect.value;
            const end = new Date(swapWeekStart);
            end.setDate(swapWeekStart.getDate() + 6);

            const payload = {
                requesterAssignmentId: swapRequesterAssignmentSelect.value,
                swapType: swapType,
                reason: swapReason.value,
                startDate: formatYMD(swapWeekStart),
                endDate: formatYMD(end)
            };

            if (swapType === 'SWAP') {
                payload.desiredWorkDate = swapDesiredWorkDate.value;
                payload.desiredShiftId = swapDesiredShiftSelect.value;
                if (!payload.desiredWorkDate || !payload.desiredShiftId) {
                    showToast('Vui lòng điền đầy đủ ca mong muốn nhận để đổi ca', 'warning');
                    return;
                }
            }



            try {
                const res = await createShiftSwapRequestApi(payload);
                if (res.ok) {
                    showToast('Tạo yêu cầu đổi/nhượng ca thành công', 'success');
                    shiftSwapModal.classList.remove('show');
                    await refreshAllData();
                } else {
                    const response = await res.json();
                    showToast(response.error?.message || 'Không thể tạo yêu cầu đổi/nhượng ca', 'error');
                }
            } catch (err) {
                console.error(err);
                showToast('Lỗi gửi yêu cầu đổi/nhượng ca', 'error');
            }
        };
    }
}

// Toggle field containers inside leave request form
function toggleLeaveFields() {
    const kind = leaveKindSelect.value;
    if (kind === 'DAILY') {
        dailyLeaveFields.classList.remove('hidden');
        shiftLeaveFields.classList.add('hidden');
    } else {
        dailyLeaveFields.classList.add('hidden');
        shiftLeaveFields.classList.remove('hidden');
    }
}

// --- Dynamic deletion handlers using custom confirm overlay ---

window.handleDeleteLeaveRequest = async function (id) {
    const confirm = await showConfirmPopup('Bạn có chắc chắn muốn hủy yêu cầu nghỉ phép này không?', {
        title: 'Hủy yêu cầu nghỉ phép',
        confirmText: 'Xác nhận hủy',
        cancelText: 'Quay lại',
        type: 'danger'
    });

    if (!confirm) return;

    try {
        const res = await deleteLeaveRequestApi(id);
        if (res.ok) {
            showToast('Đã hủy yêu cầu nghỉ phép', 'success');
            await refreshLeaveData(currentLeavePage);
        } else {
            showToast('Không thể hủy yêu cầu nghỉ phép', 'error');
        }
    } catch (err) {
        showToast('Lỗi khi hủy yêu cầu', 'error');
    }
};

window.handleDeleteDesiredShift = async function (id) {
    const confirm = await showConfirmPopup('Bạn có chắc chắn muốn hủy đăng ký ca mong muốn này không?', {
        title: 'Hủy đăng ký ca mong muốn',
        confirmText: 'Xác nhận hủy',
        cancelText: 'Quay lại',
        type: 'danger'
    });

    if (!confirm) return;

    try {
        const res = await deleteDesiredShiftRequestApi(id);
        if (res.ok) {
            showToast('Đã hủy đăng ký ca mong muốn', 'success');
            await refreshDesiredData(currentDesiredPage);
        } else {
            showToast('Không thể hủy đăng ký ca mong muốn', 'error');
        }
    } catch (err) {
        showToast('Lỗi khi hủy yêu cầu ca', 'error');
    }
};

// --- Custom Confirmation Dialog Implementation ---
/**
 * Hiển thị popup xác nhận tùy chỉnh chuẩn style thay thế cho window.confirm
 * @param {string} message Thông báo hiển thị
 * @param {object} options Các tùy chọn: title, confirmText, cancelText, type ('danger', 'warning', 'info')
 * @returns {Promise<boolean>} Trả về true nếu người dùng chọn Xác nhận, ngược lại trả về false
 */
function showConfirmPopup(message, options = {}) {
    return new Promise((resolve) => {
        const title = options.title || 'Confirm Action';
        const confirmText = options.confirmText || 'Confirm';
        const cancelText = options.cancelText || 'Cancel';
        const type = options.type || 'danger';

        let iconName = 'alert-triangle';
        let iconClass = 'confirm-icon-danger';
        let btnClass = 'btn-danger';

        if (type === 'warning') {
            iconName = 'alert-circle';
            iconClass = 'confirm-icon-warning';
            btnClass = 'btn-primary';
        } else if (type === 'info' || type === 'primary') {
            iconName = 'info';
            iconClass = 'confirm-icon-info';
            btnClass = 'btn-primary';
        }

        // Tạo phần tử overlay
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'dynamicConfirmModal';
        overlay.style.zIndex = '11000'; // Đảm bảo đè lên mọi modal khác

        overlay.innerHTML = `
            <div class="modal-container confirm-modal-container">
                <div class="confirm-icon-container">
                    <span class="confirm-icon ${iconClass}">
                        <i data-lucide="${iconName}" style="width: 32px; height: 32px;"></i>
                    </span>
                </div>
                <h3 style="font-size: 1.2rem; font-weight: 700; margin-bottom: 0.5rem; color: var(--text-main);">${title}</h3>
                <p style="color: var(--text-muted); font-size: 0.9rem; line-height: 1.5; margin-bottom: 1.5rem; word-break: break-word;">${message}</p>
                <div style="display: flex; gap: 0.75rem; justify-content: center; width: 100%;">
                    <button class="btn btn-secondary confirm-cancel-btn" style="flex: 1; padding: 0.6rem 1rem; border-radius: 8px; font-weight: 600; cursor: pointer;">${cancelText}</button>
                    <button class="btn ${btnClass} confirm-ok-btn" style="flex: 1; padding: 0.6rem 1rem; border-radius: 8px; font-weight: 600; cursor: pointer;">${confirmText}</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        // Kích hoạt icon Lucide
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }

        const cancelBtn = overlay.querySelector('.confirm-cancel-btn');
        const okBtn = overlay.querySelector('.confirm-ok-btn');

        const handleResolve = (result) => {
            overlay.classList.remove('show');
            setTimeout(() => {
                overlay.remove();
            }, 300);
            resolve(result);
        };

        cancelBtn.addEventListener('click', () => handleResolve(false));
        okBtn.addEventListener('click', () => handleResolve(true));

        // Đóng khi click ra ngoài vùng container
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                handleResolve(false);
            }
        });

        // Trigger transition hiển thị
        setTimeout(() => overlay.classList.add('show'), 10);
    });
}

// Helpers / Utilities
function getActualCurrentWeekRange() {
    const today = new Date();
    const currentMonday = new Date(today);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    currentMonday.setDate(diff);

    const startStr = formatYMD(currentMonday);
    const end = new Date(currentMonday);
    end.setDate(currentMonday.getDate() + 6);
    const endStr = formatYMD(end);
    return { startStr, endStr };
}

function formatYMD(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function formatDateVi(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
}

function translateLeaveType(type) {
    const map = {
        'SHIFT_LEAVE': 'Nghỉ ca',
        'ANNUAL_LEAVE': 'Phép năm',
        'SICK_LEAVE': 'Nghỉ ốm',
        'PERSONAL': 'Việc riêng',
        'UNPAID': 'Không lương',
        'MATERNITY': 'Thai sản'
    };
    return map[type] || type;
}

function renderApproveStatus(status) {
    status = (status || 'N').toUpperCase();
    let text = 'Chờ phê duyệt';
    let badgeClass = 'badge-warning';

    switch (status) {
        case 'A':
        case 'APPROVED':
            text = 'Đã phê duyệt';
            badgeClass = 'badge-success';
            break;
        case 'N':
        case 'PENDING':
        case 'WAITFORAPPROVE':
            text = 'Chờ phê duyệt';
            badgeClass = 'badge-warning';
            break;
        case 'R':
        case 'REJECTED':
            text = 'Từ chối';
            badgeClass = 'badge-danger';
            break;
        case 'B':
        case 'BACK':
            text = 'Trả lại';
            badgeClass = 'badge-outline';
            break;
        case 'D':
        case 'DECLINED':
            text = 'Bị từ chối';
            badgeClass = 'badge-danger';
            break;
        case 'S':
        case 'DRAFT':
            text = 'Bản thảo';
            badgeClass = 'badge-secondary';
            break;
        case 'C':
        case 'CANCEL':
            text = 'Hủy';
            badgeClass = 'badge-danger';
            break;
        case 'PR':
        case 'PROCESSING':
            text = 'Đang xử lý';
            badgeClass = 'badge-primary';
            break;
        case 'F':
        case 'FAIL':
            text = 'Lỗi';
            badgeClass = 'badge-danger';
            break;
        default:
            text = status;
            badgeClass = 'badge-secondary';
            break;
    }

    return `<span class="badge ${badgeClass}">${text}</span>`;
}

function renderApproveStatusBadge(status) {
    return renderApproveStatus(status);
}

function renderLeaveKind(kind) {
    kind = (kind || '').toUpperCase();
    let text = kind;
    let badgeClass = 'badge-primary';

    if (kind === 'DAILY') {
        text = 'Theo ngày';
    } else if (kind === 'SHIFT') {
        text = 'Theo ca';
    }

    return `<span class="badge ${badgeClass}">${text}</span>`;
}

function renderLeaveType(type) {
    type = (type || '').toUpperCase();
    let text = translateLeaveType(type) || 'N/A';
    let badgeClass = 'badge-primary';
    return `<span class="badge ${badgeClass}">${text}</span>`;
}

function openLeaveRequestDetailModal(lr) {
    const s = currentStaffDetails;
    const fullName = s ? s.fullName : 'Unknown';
    const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

    document.getElementById('leaveDetailAvatar').textContent = initials;
    document.getElementById('leaveDetailStaffName').textContent = fullName;
    document.getElementById('leaveDetailStaffCode').textContent = `Mã nhân viên: ${s?.code || lr.staffId?.substring(0, 8) || 'N/A'}`;
    document.getElementById('leaveDetailKind').innerHTML = renderLeaveKind(lr.leaveKind);
    document.getElementById('leaveDetailType').innerHTML = renderLeaveType(lr.leaveType);
    document.getElementById('leaveDetailStart').textContent = lr.startDate || 'N/A';
    document.getElementById('leaveDetailEnd').textContent = lr.endDate || 'N/A';

    const shiftDateRow = document.getElementById('leaveDetailShiftDateRow');
    const shiftInfoRow = document.getElementById('leaveDetailShiftInfoRow');

    if (lr.leaveKind === 'SHIFT') {
        shiftDateRow.style.display = 'block';
        shiftInfoRow.style.display = 'block';
        document.getElementById('leaveDetailShiftDate').textContent = lr.shiftDate || 'N/A';

        const shift = shiftsCache.find(sh => sh.id === lr.shiftId || sh.code === lr.shiftCode);
        if (shift) {
            const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
            document.getElementById('leaveDetailShiftInfo').textContent = shift.name ? `${shift.name} (${formatTime(shift.startTime)}-${formatTime(shift.endTime)})` : `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
        } else {
            document.getElementById('leaveDetailShiftInfo').textContent = lr.shiftCode || lr.shiftId || 'N/A';
        }
    } else {
        shiftDateRow.style.display = 'none';
        shiftInfoRow.style.display = 'none';
    }

    document.getElementById('leaveDetailReason').textContent = lr.reason || 'No reason provided.';

    const status = (lr.status || 'N').toUpperCase();
    const badge = document.getElementById('leaveDetailStatusBadge');
    if (badge) {
        badge.outerHTML = `<span id="leaveDetailStatusBadge">${renderApproveStatus(status)}</span>`;
    }

    const cancelBtn = document.getElementById('leaveDetailCancelBtn');
    if (cancelBtn) {
        if (status === 'PENDING') {
            cancelBtn.style.display = 'block';
            cancelBtn.onclick = () => {
                document.getElementById('leaveRequestDetailModal').classList.remove('show');
                handleDeleteLeaveRequest(lr.id);
            };
        } else {
            cancelBtn.style.display = 'none';
        }
    }

    document.getElementById('leaveRequestDetailModal').classList.add('show');
}

function openDesiredRequestDetailModal(ds) {
    const s = currentStaffDetails;
    const fullName = s ? s.fullName : 'Unknown';
    const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

    document.getElementById('desiredDetailAvatar').textContent = initials;
    document.getElementById('desiredDetailStaffName').textContent = fullName;
    document.getElementById('desiredDetailStaffCode').textContent = `Mã nhân viên: ${s?.code || ds.staffId?.substring(0, 8) || 'N/A'}`;

    const shift = shiftsCache.find(sh => sh.id === ds.shiftId || sh.code === ds.shiftCode);
    if (shift) {
        const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
        document.getElementById('desiredDetailShiftName').textContent = shift.name ? `${shift.name} (${formatTime(shift.startTime)}-${formatTime(shift.endTime)})` : `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
    } else {
        document.getElementById('desiredDetailShiftName').textContent = ds.shiftCode || 'N/A';
    }

    document.getElementById('desiredDetailWorkDate').textContent = ds.workDate || 'N/A';
    document.getElementById('desiredDetailReason').textContent = ds.reason || 'No reason provided.';

    const status = (ds.approveStatus || 'N').toUpperCase();
    const badge = document.getElementById('desiredDetailStatusBadge');
    if (badge) {
        badge.outerHTML = `<span id="desiredDetailStatusBadge">${renderApproveStatus(status)}</span>`;
    }

    const cancelBtn = document.getElementById('desiredDetailCancelBtn');
    if (cancelBtn) {
        if (status === 'PENDING') {
            cancelBtn.style.display = 'block';
            cancelBtn.onclick = () => {
                document.getElementById('desiredRequestDetailModal').classList.remove('show');
                handleDeleteDesiredShift(ds.id);
            };
        } else {
            cancelBtn.style.display = 'none';
        }
    }

    document.getElementById('desiredRequestDetailModal').classList.add('show');
}

function updateNavigatorDisplay() {
    if (scheduleViewMode === 'week') {
        const end = new Date(currentWeekStart);
        end.setDate(currentWeekStart.getDate() + 6);

        const options = { day: 'numeric', month: 'short' };
        const startStr = currentWeekStart.toLocaleDateString('vi-VN', options);
        const endStr = end.toLocaleDateString('vi-VN', options);
        const yearStr = currentWeekStart.getFullYear();

        weekDisplay.textContent = `${startStr} - ${endStr} ${yearStr}`;

        // Calculate weekly total hours
        let totalHours = 0;
        weeklyAssignments.forEach(assign => {
            const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
            if (shiftObj) {
                totalHours += shiftObj.durationHours || 8;
            } else if (assign.actualStart && assign.actualEnd) {
                const [h1, m1] = assign.actualStart.split(':').map(Number);
                const [h2, m2] = assign.actualEnd.split(':').map(Number);
                let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
                if (diff < 0) diff += 24 * 60;
                totalHours += diff / 60;
            }
        });
        if (weekTotalHoursText) {
            weekTotalHoursText.style.display = '';
            weekTotalHoursText.textContent = `Tổng ${totalHours} giờ/tuần`;
        }
        if (monthTotalHoursText) {
            monthTotalHoursText.style.display = 'none';
        }

        if (thisWeekBtn) {
            const getMondayOfDate = (date) => {
                const d = new Date(date);
                d.setHours(0, 0, 0, 0);
                const day = d.getDay();
                const diff = d.getDate() - day + (day === 0 ? -6 : 1);
                const monday = new Date(d);
                monday.setDate(diff);
                monday.setHours(0, 0, 0, 0);
                return monday;
            };
            const today = new Date();
            const currentMondayOfToday = getMondayOfDate(today);
            const viewedMonday = getMondayOfDate(currentWeekStart);

            if (viewedMonday.getTime() === currentMondayOfToday.getTime()) {
                thisWeekBtn.style.display = 'none';
            } else {
                thisWeekBtn.style.display = 'inline-flex';
            }
        }
    } else {
        // Month view
        const options = { month: 'long', year: 'numeric' };
        const monthStr = currentMonthStart.toLocaleDateString('en-GB', options);
        weekDisplay.textContent = monthStr;

        // Calculate monthly total hours
        let totalHours = 0;
        monthlyAssignments.forEach(assign => {
            const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
            if (shiftObj) {
                totalHours += shiftObj.durationHours || 8;
            } else if (assign.actualStart && assign.actualEnd) {
                const [h1, m1] = assign.actualStart.split(':').map(Number);
                const [h2, m2] = assign.actualEnd.split(':').map(Number);
                let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
                if (diff < 0) diff += 24 * 60;
                totalHours += diff / 60;
            }
        });

        if (weekTotalHoursText) {
            weekTotalHoursText.style.display = 'none';
        }
        if (monthTotalHoursText) {
            monthTotalHoursText.style.display = '';
            monthTotalHoursText.textContent = `Tổng ${totalHours} giờ/tháng`;
        }

        if (thisWeekBtn) {
            const today = new Date();
            if (currentMonthStart && currentMonthStart.getMonth() === today.getMonth() && currentMonthStart.getFullYear() === today.getFullYear()) {
                thisWeekBtn.style.display = 'none';
            } else {
                thisWeekBtn.style.display = 'inline-flex';
            }
        }
    }
}

function updateSwapNavigatorDisplay() {
    if (!swapWeekStart) return;
    const end = new Date(swapWeekStart);
    end.setDate(swapWeekStart.getDate() + 6);

    const options = { day: 'numeric', month: 'short' };
    const startStr = swapWeekStart.toLocaleDateString('en-GB', options);
    const endStr = end.toLocaleDateString('en-GB', options);
    const yearStr = swapWeekStart.getFullYear();

    const swapWeekDisplay = document.getElementById('swapWeekDisplay');
    if (swapWeekDisplay) {
        swapWeekDisplay.textContent = `${startStr} - ${endStr} ${yearStr}`;
    }

    const getMondayOfDate = (date) => {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d);
        monday.setDate(diff);
        monday.setHours(0, 0, 0, 0);
        return monday;
    };
    const today = new Date();
    const currentMondayOfToday = getMondayOfDate(today);
    const viewedMonday = getMondayOfDate(swapWeekStart);

    const swapThisWeekBtn = document.getElementById('swapThisWeekBtn');
    if (swapThisWeekBtn) {
        if (viewedMonday.getTime() === currentMondayOfToday.getTime()) {
            swapThisWeekBtn.style.display = 'none';
        } else {
            swapThisWeekBtn.style.display = 'inline-flex';
        }
    }

    const openShiftSwapModalBtn = document.getElementById('openShiftSwapModalBtn');
    if (openShiftSwapModalBtn) {
        if (viewedMonday.getTime() < currentMondayOfToday.getTime()) {
            openShiftSwapModalBtn.disabled = true;
        } else {
            openShiftSwapModalBtn.disabled = false;
        }
    }
}

async function refreshShiftSwapData() {
    updateSwapNavigatorDisplay();
    await Promise.all([
        fetchOpenShiftSwaps(0),
        fetchMyShiftSwaps(0),
        fetchAcceptedShiftSwaps(0)
    ]);
}

// Fetch personal monthly schedule
async function fetchMonthSchedule() {
    if (!currentMonthStart) return;
    const year = currentMonthStart.getFullYear();
    const month = currentMonthStart.getMonth();

    const firstDay = new Date(year, month, 1);
    const dayOfFirst = firstDay.getDay();
    const leadDays = dayOfFirst === 0 ? 6 : dayOfFirst - 1;
    const gridStart = new Date(firstDay);
    gridStart.setDate(firstDay.getDate() - leadDays);

    const lastDay = new Date(year, month + 1, 0);
    const dayOfLast = lastDay.getDay();
    const trailDays = dayOfLast === 0 ? 0 : 7 - dayOfLast;
    const gridEnd = new Date(lastDay);
    gridEnd.setDate(lastDay.getDate() + trailDays);

    const startStr = formatYMD(gridStart);
    const endStr = formatYMD(gridEnd);

    try {
        const res = await getStaffScheduleApi(currentStaffId, startStr, endStr);
        if (res.ok) {
            const response = await res.json();
            monthlyAssignments = response.data?.assignments || [];
        } else {
            monthlyAssignments = [];
        }
    } catch (err) {
        console.error("Error fetching month schedule:", err);
        monthlyAssignments = [];
    }
}

// Render Month Planner Grid
function renderMonthPlanner() {
    const monthPlannerGrid = document.getElementById('monthPlannerGrid');
    monthPlannerGrid.innerHTML = '';

    if (!currentMonthStart) return;
    const year = currentMonthStart.getFullYear();
    const month = currentMonthStart.getMonth();

    const firstDay = new Date(year, month, 1);
    const dayOfFirst = firstDay.getDay();
    const leadDays = dayOfFirst === 0 ? 6 : dayOfFirst - 1;
    const gridStart = new Date(firstDay);
    gridStart.setDate(firstDay.getDate() - leadDays);

    const lastDay = new Date(year, month + 1, 0);
    const dayOfLast = lastDay.getDay();
    const trailDays = dayOfLast === 0 ? 0 : 7 - dayOfLast;
    const gridEnd = new Date(lastDay);
    gridEnd.setDate(lastDay.getDate() + trailDays);

    const todayStr = formatYMD(new Date());

    // Determine future week logic like weekly planner
    const today = new Date();
    const thisMonday = new Date(today);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    thisMonday.setDate(diff);
    thisMonday.setHours(0, 0, 0, 0);

    const currentDay = new Date(gridStart);
    while (currentDay <= gridEnd) {
        const dayStr = formatYMD(currentDay);
        const isCurrentMonth = currentDay.getMonth() === month;

        // Check if the week containing currentDay is a future week
        const dayMonday = new Date(currentDay);
        const dayDay = currentDay.getDay();
        const dayDiff = currentDay.getDate() - dayDay + (dayDay === 0 ? -6 : 1);
        dayMonday.setDate(dayDiff);
        dayMonday.setHours(0, 0, 0, 0);
        const isFutureWeek = dayMonday > thisMonday;

        // Find assignments for this day
        const dayAssignments = monthlyAssignments.filter(a => a.workDate === dayStr);

        const cell = document.createElement('div');
        cell.className = `month-day-cell`;
        if (!isCurrentMonth) {
            cell.classList.add('other-month');
        }
        if (dayStr === todayStr) {
            cell.classList.add('today');
        }

        let shiftsHtml = '';
        if (dayAssignments.length === 0) {
            if (isFutureWeek) {
                shiftsHtml = `<div class="month-no-shift">Chưa có lịch</div>`;
            } else {
                shiftsHtml = `<div class="month-no-shift">Không có</div>`;
            }
        } else {
            shiftsHtml = `<div class="month-shift-list">`;
            dayAssignments.forEach(assign => {
                const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
                const shiftCode = shiftObj ? shiftObj.code : 'UNKNOWN';
                const shiftName = shiftObj ? shiftObj.name : 'Unknown Shift';
                const zoneObj = assign.zoneId ? zonesCache.find(z => z.id === assign.zoneId) : null;
                const zoneName = zoneObj ? zoneObj.name : null;

                const timeRange = shiftObj ? `${shiftObj.startTime.slice(0, 5)} - ${shiftObj.endTime.slice(0, 5)}` : 'N/A';
                const colorCode = shiftObj?.colorCode || '#4F46E5';

                const tooltipText = `${shiftCode} - ${shiftName}\nThời gian: ${timeRange}${zoneName ? `\nKhu vực: ${zoneName}` : ''}`;

                let zoneHtml = '';
                if (zoneName) {
                    zoneHtml = `
                        <div class="month-shift-zone">
                            <i data-lucide="map-pin" class="icon-xs" style="width: 12px; height: 12px;"></i>
                            <span>${zoneName}</span>
                        </div>
                    `;
                }

                shiftsHtml += `
                    <div class="month-shift-card" 
                         style="border-left-color: ${colorCode}; background: rgba(${hexToRgb(colorCode)}, 0.03); border-right: 1px solid var(--surface-border); border-top: 1px solid var(--surface-border); border-bottom: 1px solid var(--surface-border);"
                         title="${tooltipText}">
                        <div class="month-shift-title" style="color: ${colorCode};">${shiftCode} - ${shiftName}</div>
                        <div class="month-shift-time">
                            <i data-lucide="clock" class="icon-xs" style="width: 12px; height: 12px;"></i>
                            <span>${timeRange}</span>
                        </div>
                        ${zoneHtml}
                    </div>
                `;
            });
            shiftsHtml += `</div>`;
        }

        cell.innerHTML = `
            <div class="month-day-number">${currentDay.getDate()}</div>
            ${shiftsHtml}
        `;

        monthPlannerGrid.appendChild(cell);

        // Advance to next day
        currentDay.setDate(currentDay.getDate() + 1);
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

// Convert Hex to RGB
function hexToRgb(hex) {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '79, 70, 229';
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- SHIFT SWAP & GIVE-AWAY ACTIONS & RENDERS ---

async function loadMyShiftsForSwap() {
    swapRequesterAssignmentSelect.innerHTML = '<option value="">-- Loading your shifts... --</option>';
    try {
        const today = new Date();
        const startStr = formatYMD(today);

        const endOfWeek = new Date(swapWeekStart);
        endOfWeek.setDate(swapWeekStart.getDate() + 6);
        const endStr = formatYMD(endOfWeek);

        const res = await getStaffScheduleApi(currentStaffId, startStr, endStr);
        if (res.ok) {
            const response = await res.json();
            const assignments = response.data?.assignments || [];
            const shiftMap = new Map((response.data?.shifts || []).map(shift => [shift.id, shift]));

            // Filter out assignments that have already started (start time <= now)
            const now = new Date();
            const futureAssignments = assignments.filter(assign => {
                const shiftStartTime = shiftMap.get(assign.shiftId)?.startTime;
                if (!shiftStartTime) return false;
                const shiftStart = new Date(`${assign.workDate}T${shiftStartTime}`);
                return shiftStart > now;
            });

            if (futureAssignments.length === 0) {
                swapRequesterAssignmentSelect.innerHTML = '<option value="">-- Không có ca làm việc khả dụng --</option>';
                return;
            }

            swapRequesterAssignmentSelect.innerHTML = '<option value="">-- Chọn ca muốn Nhường/Đổi --</option>';
            futureAssignments.forEach(assign => {
                const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
                const zoneObj = zonesCache.find(z => z.id === assign.zoneId);
                const shiftName = shiftObj ? shiftObj.name : assign.shiftId;
                // const shiftName = `${shiftObj.name} (${shiftObj.startTime.slice(0, 5)} - ${shiftObj.endTime.slice(0, 5)})`
                const zoneName = zoneObj ? zoneObj.name : 'Unknown Zone';

                const opt = document.createElement('option');
                opt.value = assign.id;
                opt.textContent = `${assign.workDate}: ${shiftName} [${zoneName}]`;
                swapRequesterAssignmentSelect.appendChild(opt);
            });
        } else {
            swapRequesterAssignmentSelect.innerHTML = '<option value="">Failed to load your shifts</option>';
        }
    } catch (err) {
        console.error('Error loading shifts for swap:', err);
        swapRequesterAssignmentSelect.innerHTML = '<option value="">Error loading your shifts</option>';
    }
}

function populateDesiredShiftDropdown() {
    swapDesiredShiftSelect.innerHTML = '<option value="">-- Chọn ca muốn nhận --</option>';
    shiftsCache.forEach(shift => {
        const opt = document.createElement('option');
        opt.value = shift.id;
        opt.textContent = `${shift.name} (${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)})`;
        swapDesiredShiftSelect.appendChild(opt);
    });
}

async function fetchOpenShiftSwaps(page = 0) {
    currentAvailableShiftSwapPage = page;
    if (!currentBranchId || !swapWeekStart) return;

    const startStr = formatYMD(swapWeekStart);
    const end = new Date(swapWeekStart);
    end.setDate(swapWeekStart.getDate() + 6);
    const endStr = formatYMD(end);

    try {
        const res = await getOpenShiftSwapRequestsApi(
            currentBranchId,
            startStr,
            endStr,
            { page: currentAvailableShiftSwapPage, size: currentAvailableShiftSwapSize, sort: ["createdAt,desc"] }
        );
        if (res.ok) {
            const response = await res.json();
            const openRequests = response.data?.content || [];
            renderAvailableShiftSwaps(openRequests);
            renderStandardPagination(
                'availableShiftSwapPagination',
                response.data,
                (p) => fetchOpenShiftSwaps(p),
                (s) => { currentAvailableShiftSwapSize = s; fetchOpenShiftSwaps(0); },
                'requests'
            );
        } else {
            renderAvailableShiftSwaps([]);
        }
    } catch (err) {
        console.error('Error fetching open shift swaps:', err);
        renderAvailableShiftSwaps([]);
    }
}

async function fetchMyShiftSwaps(page = 0) {
    currentShiftSwapPage = page;
    if (!currentStaffId || !swapWeekStart) return;

    const startStr = formatYMD(swapWeekStart);
    const end = new Date(swapWeekStart);
    end.setDate(swapWeekStart.getDate() + 6);
    const endStr = formatYMD(end);

    try {
        const res = await getShiftSwapRequestsForStaffApi(
            currentStaffId,
            startStr,
            endStr,
            shiftSwapFilters,
            { page: currentShiftSwapPage, size: currentShiftSwapSize, sort: ["createdAt,desc"] }
        );
        if (res.ok) {
            const response = await res.json();
            allShiftSwaps = response.data?.content || [];
            renderMyShiftSwaps(allShiftSwaps);
            renderStandardPagination(
                'shiftSwapPagination',
                response.data,
                (p) => fetchMyShiftSwaps(p),
                (s) => { currentShiftSwapSize = s; fetchMyShiftSwaps(0); },
                'requests'
            );
        } else {
            allShiftSwaps = [];
            renderMyShiftSwaps([]);
        }
    } catch (err) {
        console.error('Error fetching my shift swaps:', err);
        allShiftSwaps = [];
        renderMyShiftSwaps([]);
    }
}

async function fetchAcceptedShiftSwaps(page = 0) {
    currentAcceptedShiftSwapPage = page;
    if (!currentStaffId || !swapWeekStart) return;

    const startStr = formatYMD(swapWeekStart);
    const end = new Date(swapWeekStart);
    end.setDate(swapWeekStart.getDate() + 6);
    const endStr = formatYMD(end);

    try {
        const res = await getAcceptedShiftSwapRequestsApi(
            currentStaffId,
            startStr,
            endStr,
            acceptedShiftSwapFilters,
            { page: currentAcceptedShiftSwapPage, size: currentAcceptedShiftSwapSize, sort: ["createdAt,desc"] }
        );
        if (res.ok) {
            const response = await res.json();
            allAcceptedShiftSwaps = response.data?.content || [];
            renderAcceptedShiftSwaps(allAcceptedShiftSwaps);
            renderStandardPagination(
                'acceptedShiftSwapPagination',
                response.data,
                (p) => fetchAcceptedShiftSwaps(p),
                (s) => { currentAcceptedShiftSwapSize = s; fetchAcceptedShiftSwaps(0); },
                'requests'
            );
        } else {
            allAcceptedShiftSwaps = [];
            renderAcceptedShiftSwaps([]);
        }
    } catch (err) {
        console.error('Error fetching accepted shift swaps:', err);
        allAcceptedShiftSwaps = [];
        renderAcceptedShiftSwaps([]);
    }
}

function renderAcceptedShiftSwaps(requests) {
    acceptedShiftSwapsTableBody.innerHTML = '';
    if (!requests || requests.length === 0) {
        acceptedShiftSwapsTableBody.innerHTML = `<tr><td colspan="7" class="empty-state" style="text-align: center; padding: 24px; color: #64748b; font-weight: 500;">Không có ca làm việc nào đã nhận.</td></tr>`;
        return;
    }

    requests.forEach(req => {
        const tr = document.createElement('tr');

        // Requester
        const tdRequester = document.createElement('td');
        tdRequester.textContent = req.requesterName ? `${req.requesterName} (${req.requesterCode})` : `Staff (${req.requesterId.slice(0, 8)})`;
        tr.appendChild(tdRequester);

        // Type
        const tdType = document.createElement('td');
        const isSwap = req.swapType === 'SWAP';
        tdType.innerHTML = `<span class="badge ${isSwap ? 'badge-primary' : 'badge-outline'}">${isSwap ? 'Đổi ca (SWAP)' : 'Nhượng ca (GIVE)'}</span>`;
        tr.appendChild(tdType);

        // Shift to Take (A's shift that B will receive)
        const tdShiftToTake = document.createElement('td');
        const shiftObj = shiftsCache.find(s => s.id === req.requesterShiftId);
        const shiftName = shiftObj ? shiftObj.name : '-';
        tdShiftToTake.textContent = `${req.requesterWorkDate}: ${shiftName}`;
        tr.appendChild(tdShiftToTake);

        // Desired Shift (for SWAP)
        const tdDesiredShift = document.createElement('td');
        if (isSwap && req.desiredShiftId) {
            const desShiftObj = shiftsCache.find(s => s.id === req.desiredShiftId);
            const desShiftName = desShiftObj ? desShiftObj.name : '-';
            tdDesiredShift.textContent = `${req.desiredWorkDate}: ${desShiftName}`;
        } else {
            tdDesiredShift.textContent = '-';
        }
        tr.appendChild(tdDesiredShift);

        // Expiration
        const tdExpires = document.createElement('td');
        tdExpires.textContent = renderDateTimeVN(req.expiresAt);
        tr.appendChild(tdExpires);

        // Status
        const tdStatus = document.createElement('td');
        tdStatus.innerHTML = renderShiftSwapStatus(req.status);
        tr.appendChild(tdStatus);

        // Manager Approved
        const tdManagerApproved = document.createElement('td');
        tdManagerApproved.innerHTML = renderApproveStatus(req.managerApprovedStatus);
        tr.appendChild(tdManagerApproved);

        acceptedShiftSwapsTableBody.appendChild(tr);
    });
}

function renderAvailableShiftSwaps(requests) {
    availableShiftSwapsTableBody.innerHTML = '';
    if (!requests || requests.length === 0) {
        availableShiftSwapsTableBody.innerHTML = `<tr><td colspan="7" class="empty-state" style="text-align: center; padding: 24px; color: #64748b; font-weight: 500;">Không có yêu cầu đổi/nhượng ca nào khả dụng.</td></tr>`;
        return;
    }

    requests.forEach(req => {
        const tr = document.createElement('tr');

        // Requester
        const tdRequester = document.createElement('td');
        tdRequester.textContent = req.requesterName ? `${req.requesterName} (${req.requesterCode})` : `Staff (${req.requesterId.slice(0, 8)})`;
        tr.appendChild(tdRequester);

        // Type
        const tdType = document.createElement('td');
        const isSwap = req.swapType === 'SWAP';
        tdType.innerHTML = `<span class="badge ${isSwap ? 'badge-primary' : 'badge-outline'}">${isSwap ? 'Đổi ca (SWAP)' : 'Nhượng ca (GIVE)'}</span>`;
        tr.appendChild(tdType);

        // Shift to Take (A's shift that B will receive)
        const tdShiftToTake = document.createElement('td');
        const shiftObj = shiftsCache.find(s => s.id === req.requesterShiftId);
        const shiftName = shiftObj ? shiftObj.name : '-';
        tdShiftToTake.textContent = `${req.requesterWorkDate}: ${shiftName}`;
        tr.appendChild(tdShiftToTake);

        // Desired Shift (for SWAP)
        const tdDesiredShift = document.createElement('td');
        if (isSwap && req.desiredShiftId) {
            const desShiftObj = shiftsCache.find(s => s.id === req.desiredShiftId);
            const desShiftName = desShiftObj ? desShiftObj.name : '-';
            tdDesiredShift.textContent = `${req.desiredWorkDate}: ${desShiftName}`;
        } else {
            tdDesiredShift.textContent = '-';
        }
        tr.appendChild(tdDesiredShift);

        // Reason
        const tdReason = document.createElement('td');
        tdReason.textContent = req.reason || '-';
        tr.appendChild(tdReason);

        // Expiration
        const tdExpires = document.createElement('td');
        tdExpires.textContent = req.expiresAt ? new Date(req.expiresAt).toLocaleString() : 'Vô thời hạn';
        tr.appendChild(tdExpires);

        // Action
        const tdAction = document.createElement('td');
        const acceptBtn = document.createElement('button');
        acceptBtn.className = 'btn btn-success btn-sm';
        acceptBtn.textContent = 'Accept';
        acceptBtn.onclick = () => window.handleAcceptShiftSwap(req.id, isSwap);
        tdAction.appendChild(acceptBtn);
        tr.appendChild(tdAction);

        availableShiftSwapsTableBody.appendChild(tr);
    });
}

function renderMyShiftSwaps(requests) {
    myShiftSwapsTableBody.innerHTML = '';
    if (!requests || requests.length === 0) {
        myShiftSwapsTableBody.innerHTML = `<tr><td colspan="8" class="empty-state" style="text-align: center; padding: 24px; color: #64748b; font-weight: 500;">Bạn chưa tạo yêu cầu nào.</td></tr>`;
        return;
    }

    requests.forEach(req => {
        const tr = document.createElement('tr');

        // Type
        const tdType = document.createElement('td');
        const isSwap = req.swapType === 'SWAP';
        tdType.innerHTML = `<span class="badge ${isSwap ? 'badge-primary' : 'badge-outline'}">${isSwap ? 'Đổi ca (SWAP)' : 'Nhượng ca (GIVE)'}</span>`;
        tr.appendChild(tdType);

        // My Shift
        const tdMyShift = document.createElement('td');
        const shiftObj = shiftsCache.find(s => s.id === req.requesterShiftId);
        const shiftName = shiftObj ? shiftObj.name : '-';
        // `${shiftObj.name} (${shiftObj.startTime.slice(0, 5)} - ${shiftObj.endTime.slice(0, 5)})` : 'Unknown Shift';
        tdMyShift.textContent = `${req.requesterWorkDate}: ${shiftName}`;
        tr.appendChild(tdMyShift);

        // Desired Shift (for SWAP)
        const tdDesiredShift = document.createElement('td');
        if (isSwap && req.desiredShiftId) {
            const desShiftObj = shiftsCache.find(s => s.id === req.desiredShiftId);
            const desShiftName = desShiftObj ? desShiftObj.name : '-';
            // `${desShiftObj.name} (${desShiftObj.startTime.slice(0, 5)} - ${desShiftObj.endTime.slice(0, 5)})` : 'Unknown Shift';
            tdDesiredShift.textContent = `${req.desiredWorkDate}: ${desShiftName}`;
        } else {
            tdDesiredShift.textContent = '-';
        }
        tr.appendChild(tdDesiredShift);

        // Expiration
        const tdExpires = document.createElement('td');
        tdExpires.textContent = !req.expiresAt ? 'Vô thời hạn' : renderDateTimeVN(req.expiresAt);
        tr.appendChild(tdExpires);

        // Status
        const tdStatus = document.createElement('td');
        tdStatus.innerHTML = renderShiftSwapStatus(req.status);
        tr.appendChild(tdStatus);

        // Target Staff
        const tdTarget = document.createElement('td');
        tdTarget.textContent = req.targetStaffName ? `${req.targetStaffName} (${req.targetStaffCode})` : (req.targetId ? `Staff (${req.targetId.slice(0, 8)})` : '-');
        tr.appendChild(tdTarget);

        // Manager Approved
        const tdManagerApproved = document.createElement('td');
        tdManagerApproved.innerHTML = renderApproveStatus(req.managerApprovedStatus);
        tr.appendChild(tdManagerApproved);

        // Action
        const tdAction = document.createElement('td');
        if (req.status === 'OPEN') {
            const cancelBtn = document.createElement('button');
            cancelBtn.className = 'btn btn-warning btn-sm';
            cancelBtn.textContent = 'Hủy';
            cancelBtn.onclick = () => window.handleCancelShiftSwap(req.id);
            tdAction.appendChild(cancelBtn);
        }
        if (req.status === 'OPEN' || req.status === 'CANCELLED' || req.status === 'REJECTED') {
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn btn-danger btn-sm ms-1';
            deleteBtn.textContent = 'Xóa';
            deleteBtn.onclick = () => window.handleDeleteShiftSwap(req.id);
            tdAction.appendChild(deleteBtn);
        }
        tr.appendChild(tdAction);

        myShiftSwapsTableBody.appendChild(tr);
    });
}

window.handleAcceptShiftSwap = async function (id, isSwap) {
    const confirmMessage = isSwap
        ? 'Bạn có chắc chắn muốn đồng ý đổi ca này không? Ca làm của bạn sẽ được đổi chéo cho đồng nghiệp này.'
        : 'Bạn có chắc chắn muốn nhận ca làm này không? Ca làm này sẽ được thêm vào lịch của bạn.';

    const confirm = await showConfirmPopup(confirmMessage, {
        title: isSwap ? 'Đồng ý Đổi ca' : 'Nhận ca làm việc',
        confirmText: 'Xác nhận',
        cancelText: 'Quay lại',
        type: 'success'
    });

    if (!confirm) return;

    try {
        const res = await acceptShiftSwapRequestApi(id);
        if (res.ok) {
            showToast('Chấp nhận yêu cầu đổi/nhượng ca thành công. Chờ quản lý duyệt!', 'success');
            await refreshAllData();
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Không thể chấp nhận yêu cầu', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Lỗi chấp nhận yêu cầu', 'error');
    }
};

window.handleCancelShiftSwap = async function (id) {
    const confirm = await showConfirmPopup('Bạn có chắc chắn muốn hủy yêu cầu đổi/nhượng ca này không?', {
        title: 'Hủy yêu cầu',
        confirmText: 'Xác nhận hủy',
        cancelText: 'Quay lại',
        type: 'danger'
    });

    if (!confirm) return;

    try {
        const res = await cancelShiftSwapRequestApi(id);
        if (res.ok) {
            showToast('Hủy yêu cầu thành công', 'success');
            await refreshAllData();
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Không thể hủy yêu cầu', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Lỗi hủy yêu cầu', 'error');
    }
};

window.handleDeleteShiftSwap = async function (id) {
    const confirm = await showConfirmPopup('Bạn có chắc chắn muốn xóa vĩnh viễn yêu cầu này không?', {
        title: 'Xóa yêu cầu',
        confirmText: 'Xác nhận xóa',
        cancelText: 'Quay lại',
        type: 'danger'
    });

    if (!confirm) return;

    try {
        const res = await deleteShiftSwapRequestApi(id);
        if (res.ok) {
            showToast('Xóa yêu cầu thành công', 'success');
            await refreshAllData();
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Không thể xóa yêu cầu', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Lỗi xóa yêu cầu', 'error');
    }
};

function renderShiftSwapStatus(status) {
    status = (status || '').toUpperCase();
    let text = status;
    let badgeClass = 'badge-secondary';

    switch (status) {
        case 'OPEN':
            text = 'Chờ nhận ca (OPEN)';
            badgeClass = 'badge-primary';
            break;
        case 'ACCEPTED':
            text = 'Đã nhận (Chờ duyệt)';
            badgeClass = 'badge-warning';
            break;
        case 'APPROVED':
            text = 'Đã duyệt (APPROVED)';
            badgeClass = 'badge-success';
            break;
        case 'REJECTED':
            text = 'Từ chối (REJECTED)';
            badgeClass = 'badge-danger';
            break;
        case 'COMPLETED':
            text = 'Hoàn thành';
            badgeClass = 'badge-success';
            break;
        case 'CANCELLED':
            text = 'Đã hủy';
            badgeClass = 'badge-danger';
            break;
        case 'EXPIRED':
            text = 'Hết hạn';
            badgeClass = 'badge-secondary';
            break;
    }

    return `<span class="badge ${badgeClass}">${text}</span>`;
}

function renderDateTimeUS(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });
}

function renderDateTimeVN(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}