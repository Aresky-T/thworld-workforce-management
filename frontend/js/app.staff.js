import { signinApi, signOutApi } from './api/auth.api.js';
import { getStaffByCodeApi, getStaffContractsApi, getAllShiftsWithFilterApi, getAllZonesWithFilterApi } from './api/common.api.js';
import {
    getBranchScheduleApi,
    getLeaveRequestsApi,
    getDesiredShiftRequestsApi,
    createLeaveRequestApi,
    deleteLeaveRequestApi,
    createDesiredShiftRequestApi,
    deleteDesiredShiftRequestApi
} from './api/schedule.api.js';

// Application State
let currentStaffId = null;
let currentBranchId = null;
let currentStaffCode = null;
let currentStaffDetails = null;

let currentWeekStart = null; // Date object (Monday)
let shiftsCache = [];
let zonesCache = [];
let weeklyAssignments = [];
let allLeaveRequests = [];
let allDesiredShifts = [];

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
            document.getElementById('branchCodeDisplay').textContent = data.branch.code;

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
}

// Refresh all sections data based on active filters
async function refreshAllData() {
    if (!currentBranchId || !currentWeekStart) return;

    const startStr = formatYMD(currentWeekStart);
    const end = new Date(currentWeekStart);
    end.setDate(currentWeekStart.getDate() + 6);
    const endStr = formatYMD(end);

    updateWeekDisplay();

    // Fetch in parallel
    await Promise.all([
        fetchMySchedule(startStr, endStr),
        fetchMyLeaveRequests(startStr, endStr),
        fetchMyDesiredShifts(startStr, endStr),
        fetchMyContracts()
    ]);

    // Update Statistics & UI elements
    updateDashboardStats();
    renderLeaveTable();
    renderDesiredTable();
    renderSchedulePlanner();
}

// Fetch personal weekly schedule
async function fetchMySchedule(startStr, endStr) {
    try {
        const res = await getBranchScheduleApi(currentBranchId, startStr, endStr);
        if (res.ok) {
            const response = await res.json();
            const assignments = response.data?.schedule?.assignments || [];
            // Filter schedule strictly to this staff member
            weeklyAssignments = assignments.filter(a => a.staffId === currentStaffId);
        } else {
            weeklyAssignments = [];
        }
    } catch (err) {
        console.error(err);
        weeklyAssignments = [];
    }
}

// Fetch personal leave requests
async function fetchMyLeaveRequests(startStr, endStr) {
    try {
        const res = await getLeaveRequestsApi(currentBranchId, startStr, endStr);
        if (res.ok) {
            const response = await res.json();
            const list = response.data || [];
            // Filter client-side by staffId
            allLeaveRequests = list.filter(r => r.staffId === currentStaffId);
        }
    } catch (err) {
        console.error(err);
    }
}

// Fetch personal desired shifts
async function fetchMyDesiredShifts(startStr, endStr) {
    try {
        const res = await getDesiredShiftRequestsApi(currentBranchId, startStr, endStr);
        if (res.ok) {
            const response = await res.json();
            const list = response.data || [];
            // Filter client-side by staffId
            allDesiredShifts = list.filter(r => r.staffId === currentStaffId);
        }
    } catch (err) {
        console.error(err);
    }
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
    // 1. Weekly Shifts & Hours count
    let totalHours = 0;
    let shiftsCount = weeklyAssignments.length;

    weeklyAssignments.forEach(assign => {
        const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
        if (shiftObj) {
            // Find duration hours
            let duration = shiftObj.durationHours || 8;
            totalHours += duration;
        } else if (assign.actualStart && assign.actualEnd) {
            const [h1, m1] = assign.actualStart.split(':').map(Number);
            const [h2, m2] = assign.actualEnd.split(':').map(Number);
            let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
            if (diff < 0) diff += 24 * 60; // wrap day
            totalHours += diff / 60;
        }
    });

    document.getElementById('dashTotalHours').textContent = `${totalHours}h`;
    document.getElementById('dashShiftsCount').textContent = shiftsCount;
    weekTotalHoursText.textContent = `${totalHours} Hours Scheduled`;

    // 2. Leave Request Statistics
    const leaveApproved = allLeaveRequests.filter(r => r.status === 'APPROVED').length;
    const leavePending = allLeaveRequests.filter(r => r.status === 'PENDING').length;
    document.getElementById('dashLeaveRequests').textContent = `${leaveApproved + leavePending} (${leavePending} chờ duyệt)`;

    // Update leave progress bar
    const leaveTotal = allLeaveRequests.length;
    document.getElementById('leaveSummaryText').textContent = `${leaveTotal} tổng cộng`;
    document.getElementById('leaveApprovedCount').textContent = `${leaveApproved} Đã duyệt`;
    document.getElementById('leavePendingCount').textContent = `${leavePending} Chờ duyệt`;
    
    const leaveApprovedPct = leaveTotal > 0 ? (leaveApproved / leaveTotal) * 100 : 0;
    const leavePendingPct = leaveTotal > 0 ? (leavePending / leaveTotal) * 100 : 0;
    document.getElementById('leaveApprovedBar').style.width = `${leaveApprovedPct}%`;
    document.getElementById('leavePendingBar').style.width = `${leavePendingPct}%`;

    // 3. Desired Shift Statistics
    const desiredApproved = allDesiredShifts.filter(r => r.approveStatus === 'APPROVED').length;
    const desiredPending = allDesiredShifts.filter(r => r.approveStatus === 'PENDING').length;
    document.getElementById('dashDesiredShifts').textContent = `${desiredApproved + desiredPending} (${desiredPending} chờ duyệt)`;

    // Update desired progress bar
    const desiredTotal = allDesiredShifts.length;
    document.getElementById('desiredSummaryText').textContent = `${desiredTotal} tổng cộng`;
    document.getElementById('desiredApprovedCount').textContent = `${desiredApproved} Đã duyệt`;
    document.getElementById('desiredPendingCount').textContent = `${desiredPending} Chờ duyệt`;

    const desiredApprovedPct = desiredTotal > 0 ? (desiredApproved / desiredTotal) * 100 : 0;
    const desiredPendingPct = desiredTotal > 0 ? (desiredPending / desiredTotal) * 100 : 0;
    document.getElementById('desiredApprovedBar').style.width = `${desiredApprovedPct}%`;
    document.getElementById('desiredPendingBar').style.width = `${desiredPendingPct}%`;

    // 4. Upcoming Shifts Table
    upcomingShiftsBody.innerHTML = '';
    if (weeklyAssignments.length === 0) {
        upcomingShiftsBody.innerHTML = '<tr><td colspan="4" class="empty-state">Không có ca làm việc nào được phân công tuần này.</td></tr>';
        return;
    }

    // Sort assignments by workDate
    const sortedAssignments = [...weeklyAssignments].sort((a, b) => new Date(a.workDate) - new Date(b.workDate));
    sortedAssignments.forEach(assign => {
        console.log(assign);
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
            assignmentsHtml = `<div class="planner-no-shift">Nghỉ</div>`;
        } else {
            dayAssignments.forEach(assign => {
                const shiftObj = shiftsCache.find(s => s.id === assign.shiftId);
                const shiftCode = shiftObj ? shiftObj.code : 'UNKNOWN';
                const shiftName = shiftObj ? shiftObj.name : 'Unknown Shift';

                const zoneObj = zonesCache.find(z => z.id === assign.zoneId);
                const zoneName = zoneObj ? zoneObj.name : 'Unknown Zone Name';

                const timeRange = shiftObj ? `${shiftObj.startTime.slice(0, 5)} - ${shiftObj.endTime.slice(0, 5)}` : 'N/A';
                const colorCode = shiftObj?.colorCode || '#4F46E5';
                
                assignmentsHtml += `
                    <div class="planner-shift-card" style="background: rgba(255, 255, 255, 0.03); border-left: 4px solid ${colorCode}; border-right: 1px solid var(--surface-border); border-top: 1px solid var(--surface-border); border-bottom: 1px solid var(--surface-border);">
                        <div class="planner-shift-title" style="color: ${colorCode};">${shiftCode} - ${shiftName}</div>
                        <div class="planner-shift-time">
                            <i data-lucide="clock" class="icon-xs" style="width: 12px; height: 12px;"></i>
                            <span>${timeRange}</span>
                        </div>
                        <div class="planner-shift-zone">
                            <i data-lucide="map-pin" class="icon-xs" style="width: 12px; height: 12px;"></i>
                            <span>${zoneName || 'Chung'}</span>
                        </div>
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
    if (allLeaveRequests.length === 0) {
        leaveRequestsTableBody.innerHTML = '<tr><td colspan="8" class="empty-state">Không có yêu cầu nghỉ phép nào.</td></tr>';
        return;
    }

    allLeaveRequests.forEach(req => {
        const tr = document.createElement('tr');
        
        let leavePeriodHtml = '';
        if (req.leaveKind === 'DAILY') {
            leavePeriodHtml = `Tử ngày ${formatDateVi(req.startDate)}`;
        } else {
            leavePeriodHtml = `Ngày ${formatDateVi(req.shiftDate)}`;
        }

        let endDateHtml = req.leaveKind === 'DAILY' ? formatDateVi(req.endDate) : '-';
        let shiftDetailsHtml = req.leaveKind === 'SHIFT' ? `Ca ${req.shiftCode || req.shiftId}` : 'Cả ngày';
        let statusBadge = renderApproveStatusBadge(req.status);

        let actionsHtml = '-';
        if (req.status === 'PENDING') {
            actionsHtml = `<button class="btn btn-danger btn-sm" onclick="handleDeleteLeaveRequest('${req.id}')">Hủy</button>`;
        }

        tr.innerHTML = `
            <td><strong>${translateLeaveType(req.leaveType)}</strong></td>
            <td><span class="badge badge-secondary">${req.leaveKind === 'DAILY' ? 'Theo ngày' : 'Theo ca'}</span></td>
            <td>${leavePeriodHtml}</td>
            <td>${endDateHtml}</td>
            <td>${shiftDetailsHtml}</td>
            <td>${req.reason || '-'}</td>
            <td>${statusBadge}</td>
            <td>${actionsHtml}</td>
        `;
        leaveRequestsTableBody.appendChild(tr);
    });
}

// Render Desired Shifts Table
function renderDesiredTable() {
    desiredShiftsTableBody.innerHTML = '';
    if (allDesiredShifts.length === 0) {
        desiredShiftsTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">Không có ca mong muốn nào đăng ký.</td></tr>';
        return;
    }

    allDesiredShifts.forEach(req => {
        const tr = document.createElement('tr');
        
        const shiftObj = shiftsCache.find(s => s.code === req.shiftCode);
        const shiftTime = shiftObj ? `${shiftObj.name} (${shiftObj.startTime.slice(0, 5)} - ${shiftObj.endTime.slice(0, 5)})` : `Mã ca: ${req.shiftCode}`;
        let statusBadge = renderApproveStatusBadge(req.approveStatus);

        let actionsHtml = '-';
        if (req.approveStatus === 'PENDING') {
            actionsHtml = `<button class="btn btn-danger btn-sm" onclick="handleDeleteDesiredShift('${req.id}')">Hủy</button>`;
        }

        tr.innerHTML = `
            <td><strong>${formatDateVi(req.workDate)}</strong></td>
            <td><span class="badge bg-primary">${req.shiftCode}</span></td>
            <td>${shiftTime}</td>
            <td>${req.reason || '-'}</td>
            <td>${statusBadge}</td>
            <td>${actionsHtml}</td>
        `;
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
                'dashboardTab': 'Staff Dashboard',
                'scheduleTab': 'My Schedule Planner',
                'leaveTab': 'Absence & Time Off Requests',
                'desiredTab': 'Preferred Work Shifts',
                'profileTab': 'My Personal Profile'
            };
            paneTitle.textContent = tabTitleMap[targetPaneId] || 'Staff Portal';
        };
    });

    // Date Week navigation actions
    weekPrevBtn.onclick = async () => {
        currentWeekStart.setDate(currentWeekStart.getDate() - 7);
        await refreshAllData();
    };

    weekNextBtn.onclick = async () => {
        currentWeekStart.setDate(currentWeekStart.getDate() + 7);
        await refreshAllData();
    };

    thisWeekBtn.onclick = async () => {
        initDates();
        await refreshAllData();
    };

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
            leaveModal.classList.remove('show');
            desiredModal.classList.remove('show');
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
                await refreshAllData();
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
                await refreshAllData();
            } else {
                const response = await res.json();
                showToast(response.error?.message || 'Không thể đăng ký ca làm việc', 'error');
            }
        } catch (err) {
            showToast('Lỗi gửi đăng ký ca làm việc', 'error');
        }
    };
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

window.handleDeleteLeaveRequest = async function(id) {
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
            await refreshAllData();
        } else {
            showToast('Không thể hủy yêu cầu nghỉ phép', 'error');
        }
    } catch (err) {
        showToast('Lỗi khi hủy yêu cầu', 'error');
    }
};

window.handleDeleteDesiredShift = async function(id) {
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
            await refreshAllData();
        } else {
            showToast('Không thể hủy đăng ký ca mong muốn', 'error');
        }
    } catch (err) {
        showToast('Lỗi khi hủy yêu cầu ca', 'error');
    }
};

// --- Custom Confirmation Dialog Implementation ---
function showConfirmPopup(message, options = {}) {
    return new Promise((resolve) => {
        const title = options.title || 'Xác nhận hành động';
        const confirmText = options.confirmText || 'Xác nhận';
        const cancelText = options.cancelText || 'Hủy';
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

        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'dynamicConfirmModal';
        overlay.style.zIndex = '11000';

        overlay.innerHTML = `
            <div class="modal-container confirm-modal-container">
                <div class="confirm-icon-container ${iconClass}">
                    <i data-lucide="${iconName}" style="width: 32px; height: 32px;"></i>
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
        
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                handleResolve(false);
            }
        });

        setTimeout(() => overlay.classList.add('show'), 10);
    });
}

// Helpers / Utilities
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

function renderApproveStatusBadge(status) {
    const map = {
        'PENDING': { label: 'Chờ duyệt', cls: 'badge-warning' },
        'APPROVED': { label: 'Đã duyệt', cls: 'badge-success' },
        'REJECTED': { label: 'Từ chối', cls: 'badge-danger' }
    };
    const s = map[status] || { label: status, cls: 'badge-secondary' };
    return `<span class="badge ${s.cls}">${s.label}</span>`;
}

function updateWeekDisplay() {
    const end = new Date(currentWeekStart);
    end.setDate(currentWeekStart.getDate() + 6);
    
    const options = { day: 'numeric', month: 'short' };
    const startStr = currentWeekStart.toLocaleDateString('en-GB', options);
    const endStr = end.toLocaleDateString('en-GB', options);
    const yearStr = currentWeekStart.getFullYear();
    
    weekDisplay.textContent = `${startStr} - ${endStr} ${yearStr}`;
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
