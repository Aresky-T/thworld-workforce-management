import { getHeaders } from "./api/index.js";
import { signinApi, signOutApi } from "./api/auth.api.js";
import { getUserByUsernameApi } from "./api/user.api.js";
import {
    createContractApi,
    createPositionApi,
    createShiftApi,
    createSkillApi,
    createStaffApi,
    createZoneApi,
    deleteContractApi,
    deletePositionApi,
    deleteShiftApi,
    deleteSkillApi,
    deleteStaffApi,
    deleteZoneApi,
    getAllPositionsApi,
    getAllPositionsWithFilterApi,
    getAllShiftsWithFilterApi,
    getAllSkillsWithFilterApi,
    getAllStaffsWithFilterApi,
    getAllZonesWithFilterApi,
    getContractByIdApi,
    getPositionByIdApi,
    getShiftByIdApi,
    getSkillByIdApi,
    getStaffByCodeApi,
    getStaffByIdApi,
    getStaffContractsApi,
    getZoneByIdApi,
    updateContractApi,
    updatePositionApi,
    updateShiftApi,
    updateSkillApi,
    updateStaffApi,
    updateZoneApi
} from "./api/common.api.js";

// const AUTH_API_BASE = 'http://localhost:8083/api/v1/auth';
// const USER_API_BASE = 'http://localhost:8083/api/v1/users';
const SCHEDULE_API_BASE = 'http://localhost:8081/api/v1/schedules';

// DOM Elements
const loginOverlay = document.getElementById('loginOverlay');
const appContainer = document.getElementById('appContainer');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');
const displayUsername = document.getElementById('displayUsername');
const displayBranch = document.getElementById('displayBranch');
const branchCodeDisplay = document.getElementById('branchCodeDisplay');

const scheduleForm = document.getElementById('scheduleForm');
const generateBtn = document.getElementById('generateBtn');
const stopBtn = document.getElementById('stopBtn');
const analyzeBtn = document.getElementById('analyzeBtn');
const clearJobsBtn = document.getElementById('clearJobsBtn');
const solverStatusBadge = document.getElementById('solverStatus');
const statusText = solverStatusBadge.querySelector('.status-text');
const scoreText = document.getElementById('scoreText');
const gridHeader = document.getElementById('gridHeader');
const gridHeaderShift = document.getElementById('gridHeaderShift');
const gridBody = document.getElementById('gridBody');
const staffStatsPanel = document.getElementById('staffStatsPanel');
const staffStatsBody = document.getElementById('staffStatsBody');
const zoneStatsPanel = document.getElementById('zoneStatsPanel');
const zoneStatsBody = document.getElementById('zoneStatsBody');
const unassignedList = document.getElementById('unassignedShiftsList');
const analysisResult = document.getElementById('analysisResult');
const constraintListBody = document.getElementById('constraintListBody');
const toastContainer = document.getElementById('toastContainer');
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');
const subTabBtns = document.querySelectorAll('.sub-tab-btn');
const subTabPanes = document.querySelectorAll('.sub-tab-pane');

const zoneGridHeaderDate = document.getElementById('zoneGridHeaderDate');
const zoneGridHeaderShift = document.getElementById('zoneGridHeaderShift');
const zoneGridBody = document.getElementById('zoneGridBody');
const leaveGridHeader = document.getElementById('leaveGridHeader');
const leaveGridBody = document.getElementById('leaveGridBody');
const desiredGridHeader = document.getElementById('desiredGridHeader');
const desiredGridBody = document.getElementById('desiredGridBody');

const staffPagination = document.getElementById('staffPagination');
const positionsTableBody = document.getElementById('positionsTableBody');
const positionsPagination = document.getElementById('positionsPagination');
const zonesPagination = document.getElementById('zonesPagination');
const shiftsPagination = document.getElementById('shiftsPagination');

// Action Bar Elements
const openScheduleConfigBtn = document.getElementById('openScheduleConfigBtn');
const scheduleConfigModal = document.getElementById('scheduleConfigModal');
const staffSearchInput = document.getElementById('staffSearchInput');
const weekPrevBtn = document.getElementById('weekPrevBtn');
const weekNextBtn = document.getElementById('weekNextBtn');
const thisWeekBtn = document.getElementById('thisWeekBtn');
const weekDisplay = document.getElementById('weekDisplay');
const publishBtn = document.getElementById('publishBtn');
const saveScheduleBtn = document.getElementById('saveScheduleBtn');
const scheduleProcessBar = document.getElementById('scheduleProcessBar');

// State
let currentBranchPlan = null;
let cachedLeaveRequests = [];
let selectedLeaveRequestId = null;
let cachedDesiredShifts = [];
let selectedDesiredShiftId = null;
let cachedZones = [];
let cachedShifts = [];
let cachedSkills = [];
let cachedPositions = [];
let schedulePositions = [];

let currentJobId = null;
let pollingInterval = null;
let editingRequirementId = null;
let currentRequirementPage = 0;
let currentRequirementSize = 10;
let currentPositionPage = 0;
let currentPositionSize = 10;
let editingPositionId = null;
let editingSkillId = null;
let currentZonePage = 0;
let currentZoneSize = 10;
let editingZoneId = null;
let currentShiftPage = 0;
let currentShiftSize = 10;
let editingShiftId = null;
let currentStaffPage = 0;
let currentStaffSize = 10;
let currentSkillPage = 0;
let currentSkillSize = 10;
let editingStaffId = null;
let viewingContractStaffId = null;
let editingContractId = null;

let currentWeekStart = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkUserSession();

    // Set default dates to current week
    const today = new Date();
    const currentMonday = new Date(today);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    currentMonday.setDate(diff);

    const currentSunday = new Date(currentMonday);
    currentSunday.setDate(currentMonday.getDate() + 6);

    document.getElementById('weekStart').valueAsDate = currentMonday;
    document.getElementById('weekEnd').valueAsDate = currentSunday;
    currentWeekStart = new Date(currentMonday);
    updateWeekDisplay();

    // Schedule Config Modal Logic
    openScheduleConfigBtn.onclick = () => {
        scheduleConfigModal.classList.add('show');
    };

    scheduleConfigModal.querySelector('.close-modal').onclick = () => {
        scheduleConfigModal.classList.remove('show');
    };

    // Week Navigation
    weekPrevBtn.onclick = () => {
        currentWeekStart.setDate(currentWeekStart.getDate() - 7);
        syncWeekDates();
    };

    weekNextBtn.onclick = () => {
        currentWeekStart.setDate(currentWeekStart.getDate() + 7);
        syncWeekDates();
    };

    thisWeekBtn.onclick = () => {
        const today = new Date();
        const currentMonday = new Date(today);
        const day = today.getDay();
        const diff = today.getDate() - day + (day === 0 ? -6 : 1);
        currentMonday.setDate(diff);
        currentWeekStart = currentMonday;
        syncWeekDates();
    };

    // Publish Button
    publishBtn.onclick = () => {
        showToast('Publish feature coming soon!', 'info');
    };

    saveScheduleBtn.onclick = async () => {
        if (!currentJobId) return;
        try {
            const res = await fetch(`${SCHEDULE_API_BASE}/jobs/${currentJobId}/save`, {
                method: 'POST',
                headers: getHeaders()
            });
            if (res.ok) {
                showToast('Schedule saved successfully!', 'success');
                saveScheduleBtn.style.display = 'none';
                publishBtn.style.display = 'inline-flex';
            } else {
                showToast('Failed to save schedule', 'error');
            }
        } catch (err) {
            console.error(err);
            showToast('Error saving schedule', 'error');
        }
    };

    // Staff Search
    staffSearchInput.oninput = (e) => {
        const query = e.target.value.toLowerCase();
        const rows = gridBody.querySelectorAll('tr');
        rows.forEach(row => {
            const staffCell = row.querySelector('.staff-cell');
            if (staffCell) {
                const text = staffCell.textContent.toLowerCase();
                row.style.display = text.includes(query) ? '' : 'none';
            }
        });
    };

    // Login logic
    loginForm.onsubmit = async (e) => {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        await handleLogin(username, password);
    };

    logoutBtn.onclick = handleLogout;

    // Tab Switching
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');

            // If switching to Shifts tab, fetch latest shifts from common-service
            if (targetId === 'shiftsTab') {
                fetchCommonShifts();
            } else if (targetId === 'zonesTab') {
                fetchCommonZones();
            } else if (targetId === 'staffsTab') {
                fetchCommonStaffs();
                if (cachedPositions.length === 0) {
                    fetchCommonPositions().then(() => populateStaffPositionSelect());
                } else {
                    populateStaffPositionSelect();
                }
            } else if (targetId === 'positionsTab') {
                fetchCommonPositions();
            }
        });
    });
    // Sub-Tab Switching
    subTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            subTabBtns.forEach(b => b.classList.remove('active'));
            subTabPanes.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-sub-tab');
            document.getElementById(targetId).classList.add('active');

            if (targetId === 'gridByLeave') {
                fetchAndRenderLeaveGrid();
            } else if (targetId === 'gridByDesired') {
                fetchAndRenderDesiredGrid();
            }
        });
    });

    // Modal Tab Switching
    const modalTabBtns = document.querySelectorAll('.modal-tab');
    const modalTabPanes = document.querySelectorAll('.modal-tab-pane');
    modalTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modalTabBtns.forEach(b => b.classList.remove('active'));
            modalTabPanes.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');

            const targetId = btn.getAttribute('data-modal-tab');
            const targetPane = document.getElementById(targetId);
            if (targetPane) {
                targetPane.classList.add('active');
            }

            if (targetId === 'configRequirementTab') {
                fetchScheduleRequirements();
                populateRequirementFormSelects();
            }
        });
    });

    // Modal Logic
    const requirementModal = document.getElementById('requirementModal');
    const requirementForm = document.getElementById('requirementForm');
    const openAddRequirementBtn = document.getElementById('openAddRequirementBtn');
    const closeRequirementModal = requirementModal.querySelector('.close-modal');
    const addSkillReqBtn = document.getElementById('addSkillReqBtn');
    const skillReqList = document.getElementById('skillReqList');

    openAddRequirementBtn.onclick = () => {
        editingRequirementId = null;
        requirementForm.reset();
        skillReqList.innerHTML = '';
        requirementModal.querySelector('h2').textContent = 'Create Schedule Requirement';
        populateRequirementFormSelects();

        // Field visibility
        document.getElementById('reqCodeGroup').style.display = 'flex';
        document.getElementById('reqCode').readOnly = false;
        document.getElementById('reqStatusGroup').style.display = 'none';
        requirementModal.classList.add('show');
    };

    document.getElementById('reqDayType').onchange = (e) => {
        const specDateRow = document.getElementById('reqSpecificDateRow');
        if (e.target.value === 'SPECIFIC_DATE') {
            specDateRow.classList.remove('hidden');
        } else {
            specDateRow.classList.add('hidden');
        }
    };

    closeRequirementModal.onclick = () => {
        requirementModal.classList.remove('show');
    };

    addSkillReqBtn.onclick = addSkillReqRow;

    const requirementTypeInput = document.getElementById('reqType');
    requirementTypeInput.addEventListener('change', (event) => {
        const value = event.target.value;
        const positionReqSec = requirementForm.querySelector("div.position-requirement-section");
        const skillReqSec = document.querySelector('div.skill-requirements-section')

        const positionReqInput = positionReqSec.querySelector('select#reqPositionCode');

        if (!value) {
            positionReqInput.value = '';
            positionReqInput.required = false;
            if (!positionReqSec.classList.contains('hidden')) {
                positionReqSec.classList.add('hidden');
            }

            skillReqList.replaceChildren();
            if (!skillReqSec.classList.contains('hidden')) {
                skillReqSec.classList.add('hidden');
            }
            return;
        }

        if (value === "BY_POSITION") {
            // visible position
            positionReqInput.required = true;
            positionReqSec.classList.remove('hidden');
            // hide skills
            skillReqList.replaceChildren();
            if (!skillReqSec.classList.contains('hidden')) {
                skillReqSec.classList.add('hidden');
            }
        } else if (value === "BY_SKILLS") {
            // hide position
            positionReqInput.value = '';
            positionReqInput.required = false;
            if (!positionReqSec.classList.contains('hidden')) {
                positionReqSec.classList.add('hidden');
            }
            // visible skills
            skillReqSec.classList.remove('hidden');
            addSkillReqRowWithData("", true);
        }
    })

    requirementForm.onsubmit = async (e) => {
        e.preventDefault();
        if (editingRequirementId) {
            await updateRequirement(editingRequirementId);
        } else {
            await createRequirement();
        }
    };

    // Skill Modal Logic
    const skillModal = document.getElementById('skillModal');
    const skillForm = document.getElementById('skillForm');
    const openAddSkillBtn = document.getElementById('openAddSkillBtn');
    const closeSkillModal = skillModal.querySelector('.close-modal');

    openAddSkillBtn.onclick = () => {
        editingSkillId = null;
        skillForm.reset();
        skillModal.querySelector('h2').textContent = 'Create New Skill';
        document.getElementById('skillCode').readOnly = false;
        skillModal.classList.add('show');
    };

    closeSkillModal.onclick = () => {
        skillModal.classList.remove('show');
    };

    skillForm.onsubmit = async (e) => {
        e.preventDefault();
        if (editingSkillId) {
            await updateSkill(editingSkillId);
        } else {
            await createSkill();
        }
    };

    // Staff Details Modal Logic
    const staffDetailsModal = document.getElementById('staffDetailsModal');
    const closeStaffDetailsModal = staffDetailsModal.querySelector('.close-modal');

    closeStaffDetailsModal.onclick = () => {
        staffDetailsModal.classList.remove('show');
    };

    window.onclick = (event) => {
        if (event.target === requirementModal) requirementModal.classList.remove('show');
        if (event.target === skillModal) skillModal.classList.remove('show');
        if (event.target === staffDetailsModal) staffDetailsModal.classList.remove('show');
        if (event.target === document.getElementById('positionModal')) document.getElementById('positionModal').classList.remove('show');
        if (event.target === document.getElementById('zoneModal')) document.getElementById('zoneModal').classList.remove('show');
        if (event.target === document.getElementById('shiftModal')) document.getElementById('shiftModal').classList.remove('show');
        if (event.target === document.getElementById('staffModal')) document.getElementById('staffModal').classList.remove('show');
        if (event.target === document.getElementById('contractsModal')) document.getElementById('contractsModal').classList.remove('show');
        if (event.target === document.getElementById('contractFormModal')) document.getElementById('contractFormModal').classList.remove('show');
    };

    // Staff Search Listener
    document.getElementById('staffSearchBtn').addEventListener('click', () => fetchCommonStaffs(0));

    // Meta Tabs Search Listeners
    document.getElementById('shiftSearchBtn').addEventListener('click', () => fetchCommonShifts(0));
    document.getElementById('zoneSearchBtn').addEventListener('click', () => fetchCommonZones(0));
    document.getElementById('skillSearchBtn').addEventListener('click', () => fetchCommonSkills(0));
    document.getElementById('positionSearchBtn').addEventListener('click', () => fetchCommonPositions(0));
    document.getElementById('reqSearchBtn').addEventListener('click', () => fetchScheduleRequirements(0));

    // Staff Modal Logic
    const staffModal = document.getElementById('staffModal');
    const staffForm = document.getElementById('staffForm');
    const openAddStaffBtn = document.getElementById('openAddStaffBtn');
    const closeStaffModal = staffModal.querySelector('.close-modal');

    openAddStaffBtn.onclick = () => {
        editingStaffId = null;
        staffForm.reset();
        document.getElementById('staffStatusGroup').style.display = 'none';
        staffModal.querySelector('h2').textContent = 'Create Staff';
        populateStaffPositionSelect();
        staffModal.classList.add('show');
    };

    closeStaffModal.onclick = () => {
        staffModal.classList.remove('show');
    };

    staffForm.onsubmit = async (e) => {
        e.preventDefault();
        if (editingStaffId) {
            await updateStaff(editingStaffId);
        } else {
            await createStaff();
        }
    };

    // Contracts Modal Logic
    const contractsModal = document.getElementById('contractsModal');
    const closeContractsModal = contractsModal.querySelector('.close-modal');
    const openAddContractBtn = document.getElementById('openAddContractBtn');

    closeContractsModal.onclick = () => contractsModal.classList.remove('show');

    openAddContractBtn.onclick = () => {
        editingContractId = null;
        document.getElementById('contractForm').reset();
        document.getElementById('contractFormModal').querySelector('h2').textContent = 'Add Contract';
        document.getElementById('contractFormModal').classList.add('show');
    };

    // Contract Form Modal Logic
    const contractFormModal = document.getElementById('contractFormModal');
    const closeContractFormModal = contractFormModal.querySelector('.close-modal');
    const contractForm = document.getElementById('contractForm');

    closeContractFormModal.onclick = () => contractFormModal.classList.remove('show');

    contractForm.onsubmit = async (e) => {
        e.preventDefault();
        if (editingContractId) {
            await updateContract(editingContractId);
        } else {
            await createContract();
        }
    };

    // Shift Modal Logic
    const shiftModal = document.getElementById('shiftModal');
    const shiftForm = document.getElementById('shiftForm');
    const openAddShiftBtn = document.getElementById('openAddShiftBtn');
    const closeShiftModal = shiftModal.querySelector('.close-modal');

    openAddShiftBtn.onclick = () => {
        editingShiftId = null;
        shiftForm.reset();
        document.getElementById('shiftCode').readOnly = false;
        document.getElementById('shiftStatusGroup').style.display = 'none';
        shiftModal.querySelector('h2').textContent = 'Create Shift';
        shiftModal.classList.add('show');
    };

    closeShiftModal.onclick = () => {
        shiftModal.classList.remove('show');
    };

    shiftForm.onsubmit = async (e) => {
        e.preventDefault();
        if (editingShiftId) {
            await updateShift(editingShiftId);
        } else {
            await createShift();
        }
    };

    // Zone Modal Logic
    const zoneModal = document.getElementById('zoneModal');
    const zoneForm = document.getElementById('zoneForm');
    const openAddZoneBtn = document.getElementById('openAddZoneBtn');
    const closeZoneModal = zoneModal.querySelector('.close-modal');

    openAddZoneBtn.onclick = () => {
        editingZoneId = null;
        zoneForm.reset();
        document.getElementById('zoneCode').readOnly = false;
        document.getElementById('zoneStatusGroup').style.display = 'none';
        zoneModal.querySelector('h2').textContent = 'Create Zone';
        populateZoneParentSelect();
        zoneModal.classList.add('show');
    };

    closeZoneModal.onclick = () => {
        zoneModal.classList.remove('show');
    };

    zoneForm.onsubmit = async (e) => {
        e.preventDefault();
        if (editingZoneId) {
            await updateZone(editingZoneId);
        } else {
            await createZone();
        }
    };

    // Position Modal Logic
    const positionModal = document.getElementById('positionModal');
    const positionForm = document.getElementById('positionForm');
    const openAddPositionBtn = document.getElementById('openAddPositionBtn');
    const closePositionModal = positionModal.querySelector('.close-modal');
    const addPosSkillBtn = document.getElementById('addPosSkillBtn');
    const posSkillList = document.getElementById('posSkillList');

    openAddPositionBtn.onclick = () => {
        editingPositionId = null;
        positionForm.reset();
        posSkillList.innerHTML = '';
        positionModal.querySelector('h2').textContent = 'Create Position';
        positionModal.classList.add('show');
        positionModal.querySelector("input#posCode").readOnly = false;
    };

    closePositionModal.onclick = () => {
        positionModal.classList.remove('show');
    };

    addPosSkillBtn.onclick = () => addPosSkillRow();

    positionForm.onsubmit = async (e) => {
        e.preventDefault();
        if (editingPositionId) {
            await updatePosition(editingPositionId);
        } else {
            await createPosition();
        }
    };

    window.onclick = (event) => {
        if (event.target === requirementModal) {
            requirementModal.classList.remove('show');
        }
        if (event.target === skillModal) {
            skillModal.classList.remove('show');
        }
        if (event.target === leaveRequestDetailModal) {
            leaveRequestDetailModal.classList.remove('show');
        }
        if (event.target === desiredRequestDetailModal) {
            desiredRequestDetailModal.classList.remove('show');
        }
    };

    // Leave Request Tab Controls & Detail Modal bindings
    const leaveRequestDetailModal = document.getElementById('leaveRequestDetailModal');
    if (leaveRequestDetailModal) {
        leaveRequestDetailModal.querySelector('.close-modal').onclick = () => {
            leaveRequestDetailModal.classList.remove('show');
        };
    }

    const leaveViewRadios = document.querySelectorAll('input[name="leaveViewMode"]');
    leaveViewRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            const val = radio.value;
            const gridTable = document.getElementById('scheduleGridLeave');
            const tableContainer = document.getElementById('leaveRequestTableContainer');
            if (val === 'grid') {
                gridTable.classList.remove('hidden');
                tableContainer.classList.add('hidden');
            } else {
                gridTable.classList.add('hidden');
                tableContainer.classList.remove('hidden');
            }
        });
    });

    const leaveApproveBtn = document.getElementById('leaveApproveBtn');
    if (leaveApproveBtn) {
        leaveApproveBtn.onclick = async () => {
            if (!selectedLeaveRequestId) return;
            try {
                await approveLeaveRequest(selectedLeaveRequestId);
                showToast('Leave request approved successfully!', 'success');
                leaveRequestDetailModal.classList.remove('show');
                await fetchAndRenderLeaveGrid();
            } catch (err) {
                console.error(err);
                showToast('Error approving leave request: ' + err.message, 'error');
            }
        };
    }

    const leaveRejectBtn = document.getElementById('leaveRejectBtn');
    if (leaveRejectBtn) {
        leaveRejectBtn.onclick = async () => {
            if (!selectedLeaveRequestId) return;
            try {
                await rejectLeaveRequest(selectedLeaveRequestId);
                showToast('Leave request rejected successfully!', 'success');
                leaveRequestDetailModal.classList.remove('show');
                await fetchAndRenderLeaveGrid();
            } catch (err) {
                console.error(err);
                showToast('Error rejecting leave request: ' + err.message, 'error');
            }
        };
    }

    // Desired Shift Tab Controls & Detail Modal bindings
    const desiredRequestDetailModal = document.getElementById('desiredRequestDetailModal');
    if (desiredRequestDetailModal) {
        desiredRequestDetailModal.querySelector('.close-modal').onclick = () => {
            desiredRequestDetailModal.classList.remove('show');
        };
    }

    const desiredViewRadios = document.querySelectorAll('input[name="desiredViewMode"]');
    desiredViewRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            const val = radio.value;
            const gridTable = document.getElementById('scheduleGridDesired');
            const tableContainer = document.getElementById('desiredRequestTableContainer');
            if (val === 'grid') {
                gridTable.classList.remove('hidden');
                tableContainer.classList.add('hidden');
            } else {
                gridTable.classList.add('hidden');
                tableContainer.classList.remove('hidden');
            }
        });
    });

    const desiredApproveBtn = document.getElementById('desiredApproveBtn');
    if (desiredApproveBtn) {
        desiredApproveBtn.onclick = async () => {
            if (!selectedDesiredShiftId) return;
            try {
                await approveDesiredShiftRequest(selectedDesiredShiftId);
                showToast('Desired shift approved successfully!', 'success');
                desiredRequestDetailModal.classList.remove('show');
                await fetchAndRenderDesiredGrid();
            } catch (err) {
                console.error(err);
                showToast('Error approving desired shift request: ' + err.message, 'error');
            }
        };
    }

    const desiredRejectBtn = document.getElementById('desiredRejectBtn');
    if (desiredRejectBtn) {
        desiredRejectBtn.onclick = async () => {
            if (!selectedDesiredShiftId) return;
            try {
                await rejectDesiredShiftRequest(selectedDesiredShiftId);
                showToast('Desired shift rejected successfully!', 'success');
                desiredRequestDetailModal.classList.remove('show');
                await fetchAndRenderDesiredGrid();
            } catch (err) {
                console.error(err);
                showToast('Error rejecting desired shift request: ' + err.message, 'error');
            }
        };
    }

    const staffGridFilterRadios = document.querySelectorAll('input[name="staffGridFilter"]');
    staffGridFilterRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            if (currentBranchPlan) {
                renderGrid(currentBranchPlan);
            }
        });
    });

    const zoneGridFilterRadios = document.querySelectorAll('input[name="zoneGridFilter"]');
    zoneGridFilterRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            if (currentBranchPlan) {
                renderZoneGrid(currentBranchPlan);
            }
        });
    });
});

// --- Authentication & Initialization ---

function checkUserSession() {
    const accessToken = localStorage.getItem('accessToken');
    const savedUsername = localStorage.getItem('username');
    if (accessToken && savedUsername) {
        showAppLayout();
        fetchUserDetails(savedUsername);
    } else {
        showLoginForm();
    }
}

async function handleLogin(username, password) {
    try {
        const res = await signinApi({ username, password });
        if (res.ok) {
            const response = await res.json();
            localStorage.setItem('accessToken', response.data);
            localStorage.setItem('username', username);
            showToast('Login successful', 'success');
            showAppLayout();
            fetchUserDetails(username);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Login failed', 'error');
        }
    } catch (err) {
        showToast('Connection error during login', 'error');
    }
}

async function handleLogout() {
    try {
        await signOutApi();
    } catch (err) {
        console.error('Logout error:', err);
    } finally {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('username');
        localStorage.removeItem('branchId');
        localStorage.removeItem('branchCode');
        showLoginForm();
        showToast('Logged out', 'info');
    }
}

function showAppLayout() {
    loginOverlay.classList.add('hidden');
    appContainer.classList.remove('hidden');
}

function showLoginForm() {
    loginOverlay.classList.remove('hidden');
    appContainer.classList.add('hidden');
}

async function fetchUserDetails(username) {
    try {
        const res = await getUserByUsernameApi(username);

        if (res.ok) {
            const { data } = await res.json();
            displayUsername.textContent = data.fullName || data.username;

            // Try to get branch from user record first
            if (data.branch) {
                setBranchSession(data.branch.id, data.branch.name, data.branch.code);
            }

            // Always attempt to fetch staff details to ensure we have the correct branch and other info
            await fetchStaffDetailsByCode(username);

            initializeData();
        } else if (res.status === 401) {
            handleLogout();
        }
    } catch (err) {
        showToast('Error fetching user details', 'error');
    }
}

async function fetchStaffDetailsByCode(code) {
    try {
        const res = await getStaffByCodeApi(code);
        if (res.ok) {
            const { data } = await res.json();
            if (data && data.branch) {
                setBranchSession(data.branch.id, data.branch.name, data.branch.code);
            }
        }
    } catch (err) {
        console.error('Error fetching staff details:', err);
    }
}

function setBranchSession(branchId, branchName, branchCode) {
    localStorage.setItem('branchId', branchId);
    if (branchCode) {
        localStorage.setItem('branchCode', branchCode);
    }
    if (document.getElementById('branchId')) {
        document.getElementById('branchId').value = branchId;
    }
    if (displayBranch) {
        displayBranch.textContent = branchName || "General Branch";
    }
    if (branchCodeDisplay) {
        branchCodeDisplay.textContent = branchCode || localStorage.getItem('branchCode') || "N/A";
    }
}

function getBranchId() {
    return localStorage.getItem('branchId') || document.getElementById('branchId')?.value;
}

function getBranchCode() {
    return localStorage.getItem('branchCode') || document.getElementById('branchCodeDisplay')?.textContent || null;
}

function initializeData() {
    fetchCommonShifts();
    fetchCommonZones();
    fetchCommonStaffs();
    fetchCommonSkills();
    fetchCommonPositions();
    fetchScheduleRequirements();
    fetchBranchSchedule();
    fetchSchedulePositions();
}

async function fetchSchedulePositions() {
    try {
        const res = await getAllPositionsApi(1000);
        if (res.ok) {
            const response = await res.json();
            schedulePositions = response.data.content || [];
        }
    } catch (err) {
        console.error('Error fetching schedule positions', err);
    }
}

// Form Submit -> Generate Schedule
scheduleForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const branchId = getBranchId();
    if (!branchId) {
        showToast('Branch ID is missing. Please contact administrator.', 'error');
        return;
    }

    const requestData = {
        branchId: branchId,
        scheduleName: document.getElementById('scheduleName').value,
        weekStart: document.getElementById('weekStart').value,
        weekEnd: document.getElementById('weekEnd').value,
    };

    try {
        generateBtn.disabled = true;
        const res = await fetch(`${SCHEDULE_API_BASE}/jobs`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(requestData)
        });

        if (res.ok) {
            const { data } = await res.json();
            const { scheduleId } = data;
            currentJobId = scheduleId;
            showToast('Started generating schedule with id: ' + currentJobId, 'info');
            startPolling();
            updateStatusUI('SOLVING_ACTIVE');

            scheduleProcessBar.style.display = 'flex';
            saveScheduleBtn.style.display = 'inline-flex';
            publishBtn.style.display = 'none';
            openScheduleConfigBtn.style.display = 'none';

            // show stop button
            stopBtn.classList.remove('hidden');
            stopBtn.disabled = false;
            // hide analyze button
            analyzeBtn.disabled = true;
            analyzeBtn.classList.add('hidden');
            // hide clear job button
            clearJobsBtn.disabled = true;
            clearJobsBtn.classList.add('hidden');
            // hide analysis result
            analysisResult.classList.add('hidden');
            // hide schedule config modal
            scheduleConfigModal.classList.remove('show');
        } else {
            const { error } = await res.json();
            showToast(error?.message || 'Error starting solver', 'error');
            generateBtn.disabled = false;
        }
    } catch (err) {
        showToast('Network error: ' + err.message, 'error');
        generateBtn.disabled = false;
    }
});

// Stop Button
stopBtn.addEventListener('click', async () => {
    if (!currentJobId) return;

    try {
        const res = await fetch(`${SCHEDULE_API_BASE}/jobs/${currentJobId}`, {
            method: 'DELETE',
            headers: getHeaders()
        });

        if (res.ok) {
            stopBtn.classList.add('hidden');
            // show analyze button
            analyzeBtn.classList.remove('hidden');
            analyzeBtn.disabled = false;
            // show clear job button
            clearJobsBtn.disabled = false;
            clearJobsBtn.classList.remove('hidden');

            showToast('Stopped solver early', 'info');
            stopPolling();
            updateStatusUI('NOT_SOLVING'); // Or whatever the exact enum is
            // await fetchSchedule(); // fetch final state
        }
    } catch (err) {
        showToast('Error stopping solver: ' + err.message, 'error');
    }
});

// Clear All Jobs
clearJobsBtn.addEventListener('click', async () => {
    try {
        const res = await fetch(`${SCHEDULE_API_BASE}/jobs`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        if (res.ok) {
            const data = await res.json();
            showToast(data.message || 'Cleared all jobs', 'success');
            stopPolling();
            resetUI();
            if (scheduleProcessBar) {
                scheduleProcessBar.style.display = 'none';
            }
            await fetchBranchSchedule();
        }
    } catch (err) {
        showToast('Error clearing jobs', 'error');
    }
});

// Analyze Button
analyzeBtn.addEventListener('click', async () => {
    if (!currentJobId) return;

    if (!analysisResult.classList.contains('hidden')) {
        analysisResult.classList.add('hidden');
        return;
    }

    try {
        analyzeBtn.disabled = true;
        const res = await fetch(`${SCHEDULE_API_BASE}/jobs/${currentJobId}/analyze`, {
            method: 'POST',
            headers: getHeaders()
        });

        const data = await res.json();
        if (res.ok) {
            renderAnalysis(data.data);
            analysisResult.classList.remove('hidden');
        } else {
            showToast('Failed to analyze: ' + data.message, 'error');
        }
    } catch (err) {
        showToast('Network error analyzing score', 'error');
    } finally {
        analyzeBtn.disabled = false;
    }
});

// Polling Logic
function startPolling() {
    if (pollingInterval) clearInterval(pollingInterval);
    fetchSchedule(); // initial fetch
    pollingInterval = setInterval(fetchSchedule, 5000);
}

function stopPolling() {
    if (pollingInterval) {
        clearInterval(pollingInterval);
        pollingInterval = null;
    }
    generateBtn.disabled = false;
    stopBtn.disabled = true;
    analyzeBtn.disabled = false;
}

async function fetchSchedule() {
    if (!currentJobId) return;

    try {
        const res = await fetch(`${SCHEDULE_API_BASE}/jobs/${currentJobId}`, {
            method: 'GET',
            headers: getHeaders()
        });
        if (!res.ok) throw new Error('Failed to fetch schedule');

        const response = await res.json();
        const plan = response.data;

        renderGrid(plan);
        renderZoneGrid(plan);
        renderLeaveGrid(plan);
        fetchCommonStaffs(); // Fetch from common-service instead of plan.staffList
        fetchCommonShifts(); // Fetch from common-service instead of plan.shiftList
        fetchCommonZones(); // Fetch from common-service instead of plan.zoneList

        updateScore(plan.score);
        updateStatusUI(plan.solverStatus);

        if (plan.solverStatus !== 'SOLVING_ACTIVE') {
            stopPolling();
            showToast('Scheduling finished!', 'success');
            // Re-fetch to get saved schedule with valid IDs and DB format instead of memory format if needed
            setTimeout(fetchBranchSchedule, 1000);
        }
    } catch (err) {
        console.error(err);
        stopPolling();
        showToast('Error fetching schedule status', 'error');
    }
}

async function fetchBranchSchedule() {
    const branchId = getBranchId();
    if (!branchId || !currentWeekStart) return;

    // Use local formatting to avoid timezone offset issues creating the wrong day
    const formatYMD = (date) => {
        const d = new Date(date);
        let month = '' + (d.getMonth() + 1);
        let day = '' + d.getDate();
        const year = d.getFullYear();

        if (month.length < 2) month = '0' + month;
        if (day.length < 2) day = '0' + day;

        return [year, month, day].join('-');
    };

    const weekStartStr = formatYMD(currentWeekStart);
    const weekEnd = new Date(currentWeekStart);
    weekEnd.setDate(currentWeekStart.getDate() + 6);
    const weekEndStr = formatYMD(weekEnd);

    try {
        const res = await fetch(`${SCHEDULE_API_BASE}/branch/${branchId}?weekStart=${weekStartStr}&weekEnd=${weekEndStr}`, {
            method: 'GET',
            headers: getHeaders()
        });

        if (!res.ok) throw new Error('Failed to fetch branch schedule');
        const response = await res.json();
        const data = response.data;

        if (!data) return;

        if (!data.schedule) {
            // No schedule for this week
            openScheduleConfigBtn.disabled = false;
            openScheduleConfigBtn.style.display = 'inline-flex';

            scheduleProcessBar.style.display = 'none';
            saveScheduleBtn.style.display = 'none';
            publishBtn.style.display = 'none';

            analyzeBtn.disabled = true;
            stopBtn.disabled = true;
            updateStatusUI('NOT_SOLVING');
            statusText.textContent = 'No Schedule';
            scoreText.textContent = 'Score: N/A';

            const emptyPlan = {
                staffList: data.staffs || [],
                shiftList: data.shifts || [],
                zoneList: data.zones || [],
                assignmentList: [],
                solverStatus: 'NOT_SOLVING'
            };

            renderGrid(emptyPlan);
            renderZoneGrid(emptyPlan);
            await fetchAndRenderLeaveGrid(emptyPlan);
            await fetchAndRenderDesiredGrid(emptyPlan);

            return;
        }

        // Schedule exists
        openScheduleConfigBtn.disabled = true;
        openScheduleConfigBtn.style.display = 'none';

        const staffMap = new Map((data.staffs || []).map(s => [s.id, s]));
        const shiftMap = new Map((data.shifts || []).map(s => [s.id, s]));
        const zoneMap = new Map((data.zones || []).map(z => [z.id, z]));

        const assignmentList = (data.schedule.assignments || []).map(a => {
            return {
                id: a.id,
                workDate: a.workDate,
                staff: a.staffId ? staffMap.get(a.staffId) : null,
                shift: a.shiftId ? shiftMap.get(a.shiftId) : null,
                zone: a.zoneId ? zoneMap.get(a.zoneId) : null,
                actualStart: a.actualStart,
                actualEnd: a.actualEnd,
                autoAssigned: a.autoAssigned,
                notes: a.notes,
                requirement: a.requirement,
            };
        });

        const plan = {
            staffList: data.staffs || [],
            shiftList: data.shifts || [],
            zoneList: data.zones || [],
            assignmentList: assignmentList,
            score: {
                hardScore: data.schedule.hardScore || 0,
                softScore: data.schedule.softScore || 0
            },
            solverStatus: data.schedule.status || 'COMPLETED'
        };

        renderGrid(plan);
        renderZoneGrid(plan);
        await fetchAndRenderLeaveGrid(plan);
        await fetchAndRenderDesiredGrid(plan);

        updateScore(plan.score);
        updateStatusUI(plan.solverStatus);

        scheduleProcessBar.style.display = 'none';
        saveScheduleBtn.style.display = 'none';
        publishBtn.style.display = 'inline-flex';

        analyzeBtn.disabled = false;

        // Hide solve controls
        stopBtn.disabled = true;

    } catch (err) {
        console.error(err);
        showToast('Error fetching branch schedule: ' + err.message, 'error');
    }
}

// UI Rendering Logic
function updateStatusUI(status) {
    solverStatusBadge.className = 'status-badge';

    if (status === 'SOLVING_ACTIVE') {
        solverStatusBadge.classList.add('status-solving');
        statusText.textContent = 'Solving...';
    } else if (status === 'NOT_SOLVING') {
        solverStatusBadge.classList.add('status-completed');
        statusText.textContent = 'Completed';
    } else {
        solverStatusBadge.classList.add('status-stopped');
        statusText.textContent = status || 'Stopped';
    }
}

function updateScore(scoreObj) {
    if (!scoreObj) {
        scoreText.textContent = 'Score: N/A';
        return;
    }
    // HardSoftScore usually looks like "0hard/-5soft"
    // The exact format depends on Timefold's serialization, usually string representation
    const scoreStr = typeof scoreObj === 'string' ? scoreObj : `${scoreObj.hardScore}hard/${scoreObj.softScore}soft`;
    scoreText.textContent = `Score: ${scoreStr}`;
}

function renderGrid(plan) {
    if (!plan) return;
    currentBranchPlan = plan;
    const { staffList, assignmentList, shiftList } = plan;

    if (!staffList || !shiftList) return;

    // Sort staffList alphabetically by code or name
    let sortedStaffList = [...staffList].sort((a, b) => {
        const nameA = a.fullName || a.code || '';
        const nameB = b.fullName || b.code || '';
        return nameA.localeCompare(nameB);
    });

    const filterValue = document.querySelector('input[name="staffGridFilter"]:checked')?.value || 'all';
    if (filterValue !== 'all') {
        sortedStaffList = sortedStaffList.filter(staff => {
            const hasStaffAssignments = assignmentList ? assignmentList.some(a => a.staff && a.staff.id === staff.id) : false;
            return filterValue === 'scheduled' ? hasStaffAssignments : !hasStaffAssignments;
        });
    }

    // 1. Determine unique dates from assignments or fallback to current week
    const dates = new Set();
    if (assignmentList && assignmentList.length > 0) {
        assignmentList.forEach(a => {
            if (a.workDate) dates.add(a.workDate);
        });
    } else if (currentWeekStart) {
        // Fallback to 7 days of the week if no assignments
        for (let i = 0; i < 7; i++) {
            const d = new Date(currentWeekStart);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            dates.add(dateStr);
        }
    }
    const sortedDates = Array.from(dates).sort();

    // 2. Sort shifts chronologically
    const sortedShifts = [...shiftList].sort((a, b) => {
        if (!a.startTime) return -1;
        if (!b.startTime) return 1;
        return a.startTime.localeCompare(b.startTime);
    });

    // 3. Render Header
    const scheduleGrid = document.getElementById('scheduleGrid');
    if (scheduleGrid) scheduleGrid.className = 'schedule-table';

    gridHeader.innerHTML = '<th rowspan="2" class="staff-header">Staff</th>';
    gridHeaderShift.innerHTML = '';

    sortedDates.forEach(date => {
        const thDate = document.createElement('th');
        thDate.className = 'grid-header-day';
        thDate.textContent = formatDate(date);
        thDate.setAttribute('colspan', sortedShifts.length);
        gridHeader.appendChild(thDate);

        sortedShifts.forEach(shift => {
            const thShift = document.createElement('th');
            thShift.className = 'grid-header-shift';
            const formatTime = (t) => t ? t.substring(0, 5) : '';
            thShift.textContent = shift.name || `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
            gridHeaderShift.appendChild(thShift);
        });
    });

    // 4. Map Assignments
    const unassigned = [];
    const assignedMap = {}; // staffId -> { date -> { shiftId -> [assignments] } }

    sortedStaffList.forEach(staff => {
        assignedMap[staff.id] = {};
        sortedDates.forEach(d => {
            assignedMap[staff.id][d] = {};
            sortedShifts.forEach(s => {
                assignedMap[staff.id][d][s.id] = [];
            });
        });
    });

    if (assignmentList) {
        assignmentList.forEach(assignment => {
            const dateStr = assignment.workDate;
            if (assignment.staff && assignment.shift) {
                const staffId = assignment.staff.id;
                const shiftId = assignment.shift.id;
                if (assignedMap[staffId] && assignedMap[staffId][dateStr] && assignedMap[staffId][dateStr][shiftId]) {
                    assignedMap[staffId][dateStr][shiftId].push(assignment);
                }
            } else if (!assignment.staff) {
                unassigned.push(assignment);
            }
        });
    }

    // 5. Render Body
    gridBody.innerHTML = '';
    sortedStaffList.forEach(staff => {
        const tr = document.createElement('tr');

        const tdName = document.createElement('td');
        tdName.className = 'staff-cell';

        // Initials for avatar
        const fullName = staff.fullName || 'Unknown';
        const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

        const posInfo = staff.position ? `<span class="staff-position">(${staff.position.name})</span>` : '';
        const codeInfo = staff.code ? `<span class="staff-code">(${staff.code})</span>` : '';

        let hasStaffAssignments = false;
        if (assignmentList) {
            hasStaffAssignments = assignmentList.some(a => a.staff && a.staff.id === staff.id);
        }
        const checkIcon = hasStaffAssignments ? `
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; margin-left: 6px; display: inline-block;" title="Scheduled"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
        ` : '';

        tdName.innerHTML = `
            <div class="staff-info-wrapper">
                <div class="staff-avatar">${initials}</div>
                <div class="staff-details">
                    <div class="staff-name" style="display: inline-flex; align-items: center;">
                        ${fullName} ${checkIcon}
                    </div>
                    <div class="staff-meta">
                        ${codeInfo}
                        ${posInfo}
                    </div>
                </div>
            </div>
        `;
        tr.appendChild(tdName);

        sortedDates.forEach(date => {
            sortedShifts.forEach(shift => {
                const td = document.createElement('td');
                const cellDiv = document.createElement('div');
                cellDiv.className = 'cell-shifts';

                // Assignments
                const assignments = assignedMap[staff.id][date][shift.id] || [];
                assignments.forEach(assignment => {
                    const zoneCard = document.createElement('div');
                    zoneCard.className = 'shift-card';
                    const zoneSpan = document.createElement('span');
                    zoneSpan.className = 'shift-zone';
                    zoneSpan.textContent = assignment.zone ? assignment.zone.name : 'Branch';
                    zoneCard.appendChild(zoneSpan);

                    cellDiv.appendChild(zoneCard);
                });

                // Leaves
                if (staff.unavailableShifts) {
                    staff.unavailableShifts.forEach(unavailable => {
                        let isUnavailable = false;
                        if (unavailable.leaveKind === 'DAILY') {
                            if (date >= unavailable.startDate && date <= unavailable.endDate) {
                                isUnavailable = true;
                            }
                        } else if (unavailable.shiftDate === date) {
                            if (!unavailable.shiftId || unavailable.shiftId === shift.id) {
                                isUnavailable = true;
                            }
                        }

                        if (isUnavailable) {
                            const leaveCard = document.createElement('div');
                            leaveCard.className = 'shift-card leave-card';
                            const leaveSpan = document.createElement('span');
                            leaveSpan.className = 'shift-time';
                            leaveSpan.textContent = 'OFF: ' + (unavailable.leaveKind || 'LEAVE');
                            leaveCard.appendChild(leaveSpan);
                            cellDiv.appendChild(leaveCard);
                        }
                    });
                }

                td.appendChild(cellDiv);
                tr.appendChild(td);
            });
        });

        gridBody.appendChild(tr);
    });

    // 6. Render Unassigned
    renderUnassigned(unassigned);

    // 7. Render Staff Statistics
    if (plan.solverStatus !== 'NOT_SOLVING' || (plan.assignmentList && plan.assignmentList.length > 0)) {
        staffStatsPanel.style.display = 'block';
        staffStatsBody.innerHTML = '';

        sortedStaffList.forEach(staff => {
            let totalMinutes = 0;
            let multipleShiftsDays = [];
            let overlapIssues = [];
            let leaveConflicts = [];

            sortedDates.forEach(date => {
                const assignedShiftsForDay = [];
                sortedShifts.forEach(shift => {
                    const assignments = assignedMap[staff.id][date][shift.id] || [];
                    if (assignments.length > 0) {
                        assignedShiftsForDay.push(shift);
                        totalMinutes += calculateShiftDuration(shift);

                        // Check leave conflict
                        if (staff.unavailableShifts) {
                            staff.unavailableShifts.forEach(unavailable => {
                                let isUnavailable = false;
                                if (unavailable.leaveKind === 'DAILY') {
                                    if (date >= unavailable.startDate && date <= unavailable.endDate) {
                                        isUnavailable = true;
                                    }
                                } else if (unavailable.shiftDate === date) {
                                    if (!unavailable.shiftId || unavailable.shiftId === shift.id) {
                                        isUnavailable = true;
                                    }
                                }
                                if (isUnavailable) {
                                    leaveConflicts.push(`Date: ${formatDate(date)}, Shift: ${shift.name || shift.startTime}`);
                                }
                            });
                        }
                    }
                });

                if (assignedShiftsForDay.length >= 2) {
                    multipleShiftsDays.push(formatDate(date));

                    // Check overlap
                    for (let i = 0; i < assignedShiftsForDay.length; i++) {
                        for (let j = i + 1; j < assignedShiftsForDay.length; j++) {
                            if (checkShiftOverlap(assignedShiftsForDay[i], assignedShiftsForDay[j])) {
                                overlapIssues.push(`Date: ${formatDate(date)}, Shifts: ${assignedShiftsForDay[i].name || assignedShiftsForDay[i].startTime} & ${assignedShiftsForDay[j].name || assignedShiftsForDay[j].startTime}`);
                            }
                        }
                    }
                }
            });

            const tr = document.createElement('tr');

            const tdName = document.createElement('td');
            const posInfo = staff.position ? `<br><span class="badge badge-outline" style="font-size: 0.65rem; padding: 1px 4px; margin-top: 4px; display: inline-block;">${staff.position.name}</span>` : '';
            tdName.innerHTML = `<strong>${staff.fullName || 'Unknown'}</strong><br><small>${staff.code || staff.id.substring(0, 8)}</small>${posInfo}`;

            const totalHours = totalMinutes / 60;
            const contract = staff.contract || { minHoursPerWeek: 0, maxHoursPerWeek: 40 };
            const min = contract.minHoursPerWeek;
            const max = contract.maxHoursPerWeek;

            let status = "";
            let statusColor = "";
            if (totalHours < min) {
                status = "Under";
                statusColor = "var(--th-warning)";
            } else if (totalHours > max) {
                status = "Over";
                statusColor = "var(--th-error)";
            } else {
                status = "OK";
                statusColor = "var(--th-success)";
            }

            const tdHours = document.createElement('td');
            tdHours.innerHTML = `<strong>${totalHours.toFixed(2)}</strong> <small>(${min}-${max})</small> <span style="color: ${statusColor}; font-weight: bold; font-size: 0.8rem;">[${status}]</span>`;

            const tdMultiple = document.createElement('td');
            if (multipleShiftsDays.length > 0) {
                multipleShiftsDays.forEach(dateStr => {
                    const div = document.createElement('div');
                    div.textContent = dateStr;
                    tdMultiple.appendChild(div);
                });
            } else {
                tdMultiple.textContent = 'None';
            }

            const tdOverlap = document.createElement('td');
            if (overlapIssues.length > 0) {
                overlapIssues.forEach(issue => {
                    const div = document.createElement('div');
                    div.style.color = 'var(--th-error)';
                    div.textContent = `${issue} 🔴`;
                    tdOverlap.appendChild(div);
                });
            } else {
                tdOverlap.style.color = 'var(--th-success)';
                tdOverlap.textContent = 'None ✅';
            }

            const tdLeave = document.createElement('td');
            if (leaveConflicts.length > 0) {
                leaveConflicts.forEach(lc => {
                    const div = document.createElement('div');
                    div.style.color = 'var(--th-error)';
                    div.textContent = `${lc} 🔴`;
                    tdLeave.appendChild(div);
                });
            } else {
                tdLeave.style.color = 'var(--th-success)';
                tdLeave.textContent = 'None ✅';
            }

            tr.appendChild(tdName);
            tr.appendChild(tdHours);
            tr.appendChild(tdMultiple);
            tr.appendChild(tdOverlap);
            tr.appendChild(tdLeave);
            staffStatsBody.appendChild(tr);
        });
    } else {
        staffStatsPanel.style.display = 'none';
    }
}

function renderZoneGrid(plan) {
    const { zoneList, shiftList, assignmentList } = plan;

    if (!shiftList) return;

    // Merge zones from both zoneList and assignmentList to capture all scheduled zones
    const zoneMap = new Map();
    if (zoneList) {
        zoneList.forEach(z => zoneMap.set(z.id, z));
    }
    if (assignmentList) {
        assignmentList.forEach(a => {
            if (a.zone && !zoneMap.has(a.zone.id)) {
                zoneMap.set(a.zone.id, a.zone);
            }
        });
    }
    const allZones = Array.from(zoneMap.values());

    // Sort allZones alphabetically by name
    let sortedZoneList = [...allZones].sort((a, b) => {
        const nameA = a.name || a.code || '';
        const nameB = b.name || b.code || '';
        return nameA.localeCompare(nameB);
    });

    const zoneFilterValue = document.querySelector('input[name="zoneGridFilter"]:checked')?.value || 'all';
    if (zoneFilterValue !== 'all') {
        sortedZoneList = sortedZoneList.filter(zone => {
            const hasZoneAssignments = assignmentList ? assignmentList.some(a => a.zone && a.zone.id === zone.id && a.staff) : false;
            return zoneFilterValue === 'scheduled' ? hasZoneAssignments : !hasZoneAssignments;
        });
    }

    // 1. Determine unique dates from assignments
    const dates = new Set();
    if (assignmentList && assignmentList.length > 0) {
        assignmentList.forEach(a => {
            if (a.workDate) dates.add(a.workDate);
        });
    } else if (currentWeekStart) {
        for (let i = 0; i < 7; i++) {
            const d = new Date(currentWeekStart);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            dates.add(dateStr);
        }
    }
    const sortedDates = Array.from(dates).sort();

    // 2. Sort shifts chronologically
    const sortedShifts = [...shiftList].sort((a, b) => {
        if (!a.startTime) return -1;
        if (!b.startTime) return 1;
        return a.startTime.localeCompare(b.startTime);
    });

    // 3. Render Header (2 Levels)
    const scheduleGridZone = document.getElementById('scheduleGridZone');
    if (scheduleGridZone) scheduleGridZone.className = 'schedule-table';

    zoneGridHeaderDate.innerHTML = '<th rowspan="2" class="zone-header">Facility Zone</th>';
    zoneGridHeaderShift.innerHTML = '';

    sortedDates.forEach(date => {
        const thDate = document.createElement('th');
        thDate.className = 'grid-header-day';
        thDate.textContent = formatDate(date);
        thDate.setAttribute('colspan', sortedShifts.length);
        zoneGridHeaderDate.appendChild(thDate);

        sortedShifts.forEach(shift => {
            const thShift = document.createElement('th');
            thShift.className = 'grid-header-shift';
            const formatTime = (t) => t ? t.substring(0, 5) : '';
            thShift.textContent = shift.name || `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
            zoneGridHeaderShift.appendChild(thShift);
        });
    });

    // 4. Map Assignments
    const assignedMap = {};
    const BRANCH_ID = 'BRANCH_LEVEL';
    assignedMap[BRANCH_ID] = {};
    sortedDates.forEach(d => {
        assignedMap[BRANCH_ID][d] = {};
        sortedShifts.forEach(s => {
            assignedMap[BRANCH_ID][d][s.id] = [];
        });
    });

    sortedZoneList.forEach(zone => {
        assignedMap[zone.id] = {};
        sortedDates.forEach(d => {
            assignedMap[zone.id][d] = {};
            sortedShifts.forEach(s => {
                assignedMap[zone.id][d][s.id] = [];
            });
        });
    });

    if (assignmentList) {
        assignmentList.forEach(assignment => {
            if (assignment.shift) {
                const dateStr = assignment.workDate;
                const shiftId = assignment.shift.id;

                if (assignment.zone) {
                    const zoneId = assignment.zone.id;
                    if (assignedMap[zoneId] && assignedMap[zoneId][dateStr] && assignedMap[zoneId][dateStr][shiftId]) {
                        assignedMap[zoneId][dateStr][shiftId].push(assignment);
                    }
                } else {
                    if (assignedMap[BRANCH_ID] && assignedMap[BRANCH_ID][dateStr] && assignedMap[BRANCH_ID][dateStr][shiftId]) {
                        assignedMap[BRANCH_ID][dateStr][shiftId].push(assignment);
                    }
                }
            }
        });
    }

    function createZoneAssignmentCard(assignment) {
        const card = document.createElement('div');
        if (assignment.staff) {
            card.className = 'shift-card';
            const staffNameSpan = document.createElement('span');
            staffNameSpan.className = 'shift-time';
            staffNameSpan.textContent = assignment.staff.code ? `${assignment.staff.code}` : `${assignment.staff.id.substring(0, 8)}`;
            card.appendChild(staffNameSpan);

            if (assignment.staff.position) {
                const posSpan = document.createElement('span');
                posSpan.className = 'shift-position';
                posSpan.style.fontSize = '0.7rem';
                posSpan.style.display = 'block';
                posSpan.style.opacity = '0.8';
                posSpan.textContent = `[${assignment.staff.position.name}]`;
                card.appendChild(posSpan);
            }
        } else {
            card.className = 'shift-card warning-card';
            const warningSpan = document.createElement('span');
            warningSpan.className = 'shift-time';
            warningSpan.textContent = 'Missing Staff';
            card.appendChild(warningSpan);
            if (assignment.requirement) {
                const position = schedulePositions.find(p => p.id === assignment.requirement.positionId);
                if (position) {
                    const posSpan = document.createElement('span');
                    posSpan.className = 'shift-position';
                    posSpan.style.fontSize = '0.7rem';
                    posSpan.style.display = 'block';
                    posSpan.style.opacity = '0.8';
                    posSpan.textContent = `[${position.name}]`;
                    card.appendChild(posSpan);
                }
            }
        }
        return card;
    }

    // 5. Render Body
    zoneGridBody.innerHTML = '';

    // Render Branch Level first
    const branchTr = document.createElement('tr');
    branchTr.className = 'branch-row';
    branchTr.style.background = 'rgba(255, 255, 255, 0.05)';
    const branchTdName = document.createElement('td');
    branchTdName.className = 'staff-cell';
    branchTdName.innerHTML = '<strong>Branch Level</strong>';
    branchTr.appendChild(branchTdName);

    sortedDates.forEach(date => {
        sortedShifts.forEach(shift => {
            const td = document.createElement('td');
            const cellDiv = document.createElement('div');
            cellDiv.className = 'cell-shifts';
            const assignments = assignedMap[BRANCH_ID][date][shift.id] || [];
            assignments.forEach(assignment => {
                cellDiv.appendChild(createZoneAssignmentCard(assignment));
            });
            td.appendChild(cellDiv);
            branchTr.appendChild(td);
        });
    });
    zoneGridBody.appendChild(branchTr);

    // Render Zone Rows
    sortedZoneList.forEach(zone => {
        const tr = document.createElement('tr');

        const tdName = document.createElement('td');
        tdName.className = 'staff-cell';

        let hasZoneAssignments = false;
        if (assignmentList) {
            hasZoneAssignments = assignmentList.some(a => a.zone && a.zone.id === zone.id && a.staff);
        }
        const checkIcon = hasZoneAssignments ? `
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; margin-left: 6px; display: inline-block;" title="Scheduled"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
        ` : '';

        tdName.innerHTML = `<span style="display: inline-flex; align-items: center;">${zone.name || `Zone ${zone.code}`} ${checkIcon}</span>`;
        tr.appendChild(tdName);

        sortedDates.forEach(date => {
            sortedShifts.forEach(shift => {
                const td = document.createElement('td');
                const cellDiv = document.createElement('div');
                cellDiv.className = 'cell-shifts';

                const assignments = assignedMap[zone.id][date][shift.id] || [];
                assignments.forEach(assignment => {
                    cellDiv.appendChild(createZoneAssignmentCard(assignment));
                });

                td.appendChild(cellDiv);
                tr.appendChild(td);
            });
        });

        zoneGridBody.appendChild(tr);
    });

    // 6. Render Zone Statistics
    if (plan.solverStatus !== 'NOT_SOLVING' || (plan.assignmentList && plan.assignmentList.length > 0)) {
        zoneStatsPanel.style.display = 'block';
        zoneStatsBody.innerHTML = '';
        const reqList = plan.requirementList || [];

        function normalizeDate(d) {
            if (!d) return null;
            if (Array.isArray(d)) {
                return `${d[0]}-${String(d[1]).padStart(2, '0')}-${String(d[2]).padStart(2, '0')}`;
            }
            return d;
        }

        // Helper to create a statistics row
        function createStatsRow(zoneName, rawDate, shift, count, minReq) {
            const tr = document.createElement('tr');
            const tdZone = document.createElement('td');
            tdZone.textContent = zoneName;
            const tdDate = document.createElement('td');
            tdDate.textContent = formatDate(rawDate);
            const tdShift = document.createElement('td');
            tdShift.textContent = shift.name || shift.startTime;

            const tdStatus = document.createElement('td');
            if (count >= minReq) {
                tdStatus.style.color = 'var(--th-success)';
                tdStatus.textContent = `Met (${count}/${minReq}) ✅`;
            } else {
                tdStatus.style.color = 'var(--th-error)';
                tdStatus.textContent = `Missing (${count}/${minReq}) 🔴`;
            }

            tr.appendChild(tdZone);
            tr.appendChild(tdDate);
            tr.appendChild(tdShift);
            tr.appendChild(tdStatus);
            return tr;
        }

        sortedDates.forEach(rawDate => {
            const date = normalizeDate(rawDate);
            const dayType = getDayTypeStr(date);
            sortedShifts.forEach(shift => {
                const dailyReqs = reqList.filter(r => {
                    const specDate = normalizeDate(r.specificDate);
                    const rDayType = typeof r.dayType === 'string' ? r.dayType : r.dayType?.id;
                    return specDate === date || rDayType === dayType;
                });

                // Statistics for each zone (using merged sortedZoneList)
                sortedZoneList.forEach(zone => {
                    let minReq = 0;
                    let foundReq = false;

                    let exact = dailyReqs.find(r => r.zoneId === zone.id && r.shiftId === shift.id);
                    if (exact) {
                        minReq = exact.minStaffCount || 0;
                        foundReq = true;
                    } else {
                        let zoneOnly = dailyReqs.find(r => r.zoneId === zone.id && !r.shiftId);
                        if (zoneOnly) {
                            minReq = zoneOnly.minStaffCount || 0;
                            foundReq = true;
                        }
                    }

                    if (foundReq) {
                        const assignments = (assignedMap[zone.id] && assignedMap[zone.id][rawDate] && assignedMap[zone.id][rawDate][shift.id]) || [];
                        const count = assignments.filter(a => a.staff).length;
                        zoneStatsBody.appendChild(createStatsRow(zone.name || `Zone ${zone.code}`, rawDate, shift, count, minReq));
                    }
                });

                // Statistics for Branch Level (requirements with no zoneId)
                let branchExact = dailyReqs.find(r => !r.zoneId && r.shiftId === shift.id);
                if (!branchExact) {
                    branchExact = dailyReqs.find(r => !r.zoneId && !r.shiftId);
                }
                if (branchExact) {
                    const minReq = branchExact.minStaffCount || 0;
                    const assignments = (assignedMap[BRANCH_ID] && assignedMap[BRANCH_ID][rawDate] && assignedMap[BRANCH_ID][rawDate][shift.id]) || [];
                    const count = assignments.filter(a => a.staff).length;
                    zoneStatsBody.appendChild(createStatsRow('Branch Level', rawDate, shift, count, minReq));
                }
            });
        });

        if (zoneStatsBody.children.length === 0) {
            zoneStatsBody.innerHTML = '<tr><td colspan="4" class="empty-state">No requirement found for this period.</td></tr>';
        }
    } else {
        zoneStatsPanel.style.display = 'none';
    }
}

function renderLeaveGrid(plan) {
    const { staffList, assignmentList, shiftList } = plan;
    if (!staffList || !leaveGridHeader || !leaveGridBody) return;

    // 1. Determine date range
    const dates = new Set();
    if (assignmentList && assignmentList.length > 0) {
        assignmentList.forEach(a => {
            if (a.workDate) dates.add(a.workDate);
        });
    } else if (currentWeekStart) {
        for (let i = 0; i < 7; i++) {
            const d = new Date(currentWeekStart);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            dates.add(dateStr);
        }
    }
    const sortedDates = Array.from(dates).sort();

    // 2. Render Header
    leaveGridHeader.innerHTML = '<th class="staff-header">Staff</th>';
    sortedDates.forEach(date => {
        const th = document.createElement('th');
        th.className = 'grid-header-day';
        th.textContent = formatDate(date);
        leaveGridHeader.appendChild(th);
    });

    // 3. Render Body
    leaveGridBody.innerHTML = '';
    staffList.forEach(staff => {
        const tr = document.createElement('tr');
        const tdName = document.createElement('td');
        tdName.className = 'staff-cell';

        const fullName = staff.fullName || 'Unknown';
        const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
        const posInfo = staff.position ? `<span class="staff-position">(${staff.position.name})</span>` : '';

        tdName.innerHTML = `
            <div class="staff-info-wrapper">
                <div class="staff-avatar">${initials}</div>
                <div class="staff-details">
                    <div class="staff-name">
                        ${fullName} <span class="staff-code">${staff.code || staff.id.substring(0, 8)}</span>
                    </div>
                    <div class="staff-meta">
                        ${posInfo}
                    </div>
                </div>
            </div>
        `;
        tr.appendChild(tdName);

        sortedDates.forEach(date => {
            const td = document.createElement('td');
            const cellDiv = document.createElement('div');
            cellDiv.className = 'cell-shifts';

            if (staff.unavailableShifts) {
                staff.unavailableShifts.forEach(unavailable => {
                    if (unavailable.leaveKind === 'DAILY') {
                        if (date >= unavailable.startDate && date <= unavailable.endDate) {
                            cellDiv.appendChild(createLeaveCard(unavailable, shiftList));
                        }
                    } else if (unavailable.shiftDate === date) {
                        cellDiv.appendChild(createLeaveCard(unavailable, shiftList));
                    }
                });
            }

            td.appendChild(cellDiv);
            tr.appendChild(td);
        });
        leaveGridBody.appendChild(tr);
    });
}

async function fetchLeaveRequests() {
    const branchId = getBranchId();
    if (!branchId || !currentWeekStart) return [];

    const formatYMD = (date) => {
        const d = new Date(date);
        let month = '' + (d.getMonth() + 1);
        let day = '' + d.getDate();
        const year = d.getFullYear();
        if (month.length < 2) month = '0' + month;
        if (day.length < 2) day = '0' + day;
        return [year, month, day].join('-');
    };

    const weekStartStr = formatYMD(currentWeekStart);
    const weekEnd = new Date(currentWeekStart);
    weekEnd.setDate(currentWeekStart.getDate() + 6);
    const weekEndStr = formatYMD(weekEnd);

    const url = `${SCHEDULE_API_BASE.replace('/schedules', '')}/staff-requests/leave/${branchId}?weekStart=${weekStartStr}&weekEnd=${weekEndStr}`;
    const res = await fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch leave requests');
    const json = await res.json();
    return json.data || [];
}

async function approveLeaveRequest(requestId) {
    const url = `${SCHEDULE_API_BASE.replace('/schedules', '')}/staff-requests/leave/${requestId}/approve`;
    const res = await fetch(url, {
        method: 'PATCH',
        headers: getHeaders()
    });
    if (!res.ok) throw new Error('Failed to approve leave request');
    return await res.json();
}

async function rejectLeaveRequest(requestId) {
    const url = `${SCHEDULE_API_BASE.replace('/schedules', '')}/staff-requests/leave/${requestId}/reject`;
    const res = await fetch(url, {
        method: 'PATCH',
        headers: getHeaders()
    });
    if (!res.ok) throw new Error('Failed to reject leave request');
    return await res.json();
}

async function fetchDesiredShifts() {
    const branchId = getBranchId();
    if (!branchId || !currentWeekStart) return [];

    const formatYMD = (date) => {
        const d = new Date(date);
        let month = '' + (d.getMonth() + 1);
        let day = '' + d.getDate();
        const year = d.getFullYear();
        if (month.length < 2) month = '0' + month;
        if (day.length < 2) day = '0' + day;
        return [year, month, day].join('-');
    };

    const weekStartStr = formatYMD(currentWeekStart);
    const weekEnd = new Date(currentWeekStart);
    weekEnd.setDate(currentWeekStart.getDate() + 6);
    const weekEndStr = formatYMD(weekEnd);

    const url = `${SCHEDULE_API_BASE.replace('/schedules', '')}/staff-requests/desired-shift/${branchId}?weekStart=${weekStartStr}&weekEnd=${weekEndStr}`;
    const res = await fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch desired shifts');
    const json = await res.json();
    return json.data || [];
}

async function approveDesiredShiftRequest(requestId) {
    const url = `${SCHEDULE_API_BASE.replace('/schedules', '')}/staff-requests/desired-shift/${requestId}/approve`;
    const res = await fetch(url, {
        method: 'PATCH',
        headers: getHeaders()
    });
    if (!res.ok) throw new Error('Failed to approve desired shift request');
    return await res.json();
}

async function rejectDesiredShiftRequest(requestId) {
    const url = `${SCHEDULE_API_BASE.replace('/schedules', '')}/staff-requests/desired-shift/${requestId}/reject`;
    const res = await fetch(url, {
        method: 'PATCH',
        headers: getHeaders()
    });
    if (!res.ok) throw new Error('Failed to reject desired shift request');
    return await res.json();
}

function createDesiredShiftCard(desired, shiftList) {
    const div = document.createElement('div');
    div.className = 'shift-card desired-shift-card';
    div.style.cursor = 'pointer';

    const status = (desired.approveStatus || 'N').toUpperCase();
    if (status === 'N') {
        div.style.borderLeftColor = '#f59e0b';
    } else if (status === 'R' || status === 'D' || status === 'C' || status === 'F') {
        div.style.borderLeftColor = '#94a3b8';
        div.style.opacity = '0.65';
    } else {
        div.style.borderLeftColor = '#10b981';
    }

    const typeSpan = document.createElement('span');
    typeSpan.className = 'shift-time';
    typeSpan.textContent = 'DESIRED';
    div.appendChild(typeSpan);

    const shift = desired.shift || (desired.shiftId && shiftList ? shiftList.find(s => s.id === desired.shiftId) : null);
    if (shift) {
        const detailSpan = document.createElement('span');
        detailSpan.className = 'shift-zone';
        if (status === 'N') {
            detailSpan.style.color = '#d97706';
        } else if (status === 'R' || status === 'D') {
            detailSpan.style.color = '#64748b';
        } else {
            detailSpan.style.color = '#10b981';
        }

        const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
        let timeInfo = '';
        if (shift.name) {
            timeInfo = `${shift.name}`;
        } else if (shift.startTime && shift.endTime) {
            timeInfo = `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
        } else {
            timeInfo = 'Unknown Shift';
        }

        detailSpan.textContent = `${timeInfo}`;
        div.appendChild(detailSpan);
    }

    const statusDiv = document.createElement('div');
    statusDiv.className = 'mt-1';
    statusDiv.style.fontSize = '0.7rem';
    statusDiv.innerHTML = renderApproveStatus(status);
    div.appendChild(statusDiv);

    div.onclick = (e) => {
        e.stopPropagation();
        openDesiredRequestDetailModal(desired);
    };

    return div;
}

function renderDesiredGrid(plan) {
    const { staffList, assignmentList, shiftList } = plan;
    if (!staffList || !desiredGridHeader || !desiredGridBody) return;

    const dates = new Set();
    if (assignmentList && assignmentList.length > 0) {
        assignmentList.forEach(a => {
            if (a.workDate) dates.add(a.workDate);
        });
    } else if (currentWeekStart) {
        for (let i = 0; i < 7; i++) {
            const d = new Date(currentWeekStart);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            dates.add(dateStr);
        }
    }
    const sortedDates = Array.from(dates).sort();

    desiredGridHeader.innerHTML = '<th class="staff-header">Staff</th>';
    sortedDates.forEach(date => {
        const th = document.createElement('th');
        th.className = 'grid-header-day';
        th.textContent = formatDate(date);
        desiredGridHeader.appendChild(th);
    });

    desiredGridBody.innerHTML = '';
    staffList.forEach(staff => {
        const tr = document.createElement('tr');
        const tdName = document.createElement('td');
        tdName.className = 'staff-cell';

        const fullName = staff.fullName || 'Unknown';
        const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
        const posInfo = staff.position ? `<span class="staff-position">(${staff.position.name})</span>` : '';

        tdName.innerHTML = `
            <div class="staff-info-wrapper">
                <div class="staff-avatar">${initials}</div>
                <div class="staff-details">
                    <div class="staff-name">
                        ${fullName} <span class="staff-code">${staff.code || staff.id.substring(0, 8)}</span>
                    </div>
                    <div class="staff-meta">
                        ${posInfo}
                    </div>
                </div>
            </div>
        `;
        tr.appendChild(tdName);

        sortedDates.forEach(date => {
            const td = document.createElement('td');
            const cellDiv = document.createElement('div');
            cellDiv.className = 'cell-shifts';

            if (staff.desiredShifts) {
                staff.desiredShifts.forEach(desired => {
                    if (desired.workDate === date) {
                        cellDiv.appendChild(createDesiredShiftCard(desired, shiftList));
                    }
                });
            }

            td.appendChild(cellDiv);
            tr.appendChild(td);
        });
        desiredGridBody.appendChild(tr);
    });
}

function renderDesiredRequestTable(desiredList, staffList, shiftList) {
    const tableBody = document.getElementById('desiredRequestTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (desiredList.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted p-4">No desired shifts requests found for this week.</td></tr>';
        return;
    }

    desiredList.forEach(ds => {
        const staff = staffList.find(s => s.id === ds.staffId);
        const shift = shiftList.find(s => s.id === ds.shiftId);

        const tr = document.createElement('tr');

        const tdStaff = document.createElement('td');
        tdStaff.className = 'staff-cell';
        const fullName = staff ? staff.fullName : 'Unknown';
        const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
        const posInfo = staff?.position ? `<span class="staff-position">(${staff.position.name})</span>` : '';
        tdStaff.innerHTML = `
            <div class="staff-info-wrapper">
                <div class="staff-avatar">${initials}</div>
                <div class="staff-details">
                    <div class="staff-name">
                        ${fullName} <span class="staff-code">${staff?.code || ds.staffId.substring(0, 8)}</span>
                    </div>
                    <div class="staff-meta">
                        ${posInfo}
                    </div>
                </div>
            </div>
        `;
        tr.appendChild(tdStaff);

        const tdShift = document.createElement('td');
        if (shift) {
            const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
            tdShift.textContent = shift.name ? `${shift.name} (${formatTime(shift.startTime)}-${formatTime(shift.endTime)})` : `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
        } else {
            tdShift.textContent = 'N/A';
        }
        tr.appendChild(tdShift);

        const tdWorkDate = document.createElement('td');
        tdWorkDate.textContent = ds.workDate || 'N/A';
        tr.appendChild(tdWorkDate);

        const tdReason = document.createElement('td');
        tdReason.textContent = ds.reason || 'N/A';
        tdReason.style.maxWidth = '150px';
        tdReason.style.overflow = 'hidden';
        tdReason.style.textOverflow = 'ellipsis';
        tdReason.style.whiteSpace = 'nowrap';
        tr.appendChild(tdReason);

        const tdStatus = document.createElement('td');
        tdStatus.innerHTML = renderApproveStatus(ds.approveStatus);
        tr.appendChild(tdStatus);

        const tdAction = document.createElement('td');
        const btnDetails = document.createElement('button');
        btnDetails.className = 'btn btn-outline btn-sm';
        btnDetails.textContent = 'Details';
        btnDetails.addEventListener('click', () => {
            openDesiredRequestDetailModal(ds);
        });
        tdAction.appendChild(btnDetails);
        tr.appendChild(tdAction);

        tableBody.appendChild(tr);
    });
}

async function fetchAndRenderDesiredGrid(plan) {
    if (!plan && currentBranchPlan) {
        plan = currentBranchPlan;
    } else if (plan) {
        currentBranchPlan = plan;
    }
    if (!plan) return;

    try {
        const desiredShifts = await fetchDesiredShifts();
        cachedDesiredShifts = desiredShifts;

        const mappedStaffList = plan.staffList.map(staff => {
            const staffDesireds = desiredShifts.filter(ds => ds.staffId === staff.id);
            const desiredList = staffDesireds.map(ds => {
                const shift = plan.shiftList.find(s => s.id === ds.shiftId) || null;
                return {
                    id: ds.id,
                    staffId: ds.staffId,
                    shiftId: ds.shiftId,
                    shift: shift,
                    workDate: ds.workDate,
                    approveStatus: ds.approveStatus,
                    reason: ds.reason
                };
            });
            return {
                ...staff,
                desiredShifts: desiredList
            };
        });

        const gridPlan = {
            ...plan,
            staffList: mappedStaffList
        };

        renderDesiredGrid(gridPlan);
        renderDesiredRequestTable(desiredShifts, plan.staffList, plan.shiftList);
    } catch (err) {
        console.error('Error rendering desired shifts:', err);
        showToast('Error rendering desired shifts: ' + err.message, 'error');
    }
}

function openDesiredRequestDetailModal(ds) {
    selectedDesiredShiftId = ds.id;

    const staff = currentBranchPlan?.staffList.find(s => s.id === ds.staffId);
    const fullName = staff ? staff.fullName : 'Unknown';
    const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

    document.getElementById('desiredDetailAvatar').textContent = initials;
    document.getElementById('desiredDetailStaffName').textContent = fullName;
    document.getElementById('desiredDetailStaffCode').textContent = `Staff Code: ${staff?.code || ds.staffId.substring(0, 8)}`;

    const shift = ds.shift || currentBranchPlan?.shiftList.find(s => s.id === ds.shiftId);
    if (shift) {
        const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
        document.getElementById('desiredDetailShiftName').textContent = shift.name ? `${shift.name} (${formatTime(shift.startTime)}-${formatTime(shift.endTime)})` : `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
    } else {
        document.getElementById('desiredDetailShiftName').textContent = 'N/A';
    }

    document.getElementById('desiredDetailWorkDate').textContent = ds.workDate || 'N/A';
    document.getElementById('desiredDetailReason').textContent = ds.reason || 'No reason provided.';

    const status = (ds.approveStatus || 'N').toUpperCase();
    const badge = document.getElementById('desiredDetailStatusBadge');
    if (badge) {
        badge.outerHTML = `<span id="desiredDetailStatusBadge">${renderApproveStatus(status)}</span>`;
    }

    const approveBtn = document.getElementById('desiredApproveBtn');
    const rejectBtn = document.getElementById('desiredRejectBtn');
    if (status === 'N') {
        approveBtn.style.display = 'block';
        rejectBtn.style.display = 'block';
    } else {
        approveBtn.style.display = 'none';
        rejectBtn.style.display = 'none';
    }

    document.getElementById('desiredRequestDetailModal').classList.add('show');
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
            badgeClass = 'badge-info';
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
    let text = type || 'N/A';
    let badgeClass = 'badge badge-primary';

    switch (type) {
        case 'SHIFT_LEAVE':
            text = 'Nghỉ ca';
            break;
        case 'ANNUAL_LEAVE':
            text = 'Nghỉ phép năm';
            break;
        case 'SICK_LEAVE':
            text = 'Nghỉ ốm';
            break;
        case 'PERSONAL':
            text = 'Việc riêng';
            break;
        case 'UNPAID':
            text = 'Nghỉ không lương';
            break;
        case 'MATERNITY':
            text = 'Nghỉ thai sản';
            break;
    }

    return `<span class="badge ${badgeClass}">${text}</span>`;
}

function renderLeaveRequestTable(leaveRequests, staffList, shiftList) {
    const tableBody = document.getElementById('leaveRequestTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (!leaveRequests || leaveRequests.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="10" class="empty-state" style="text-align: center; padding: 24px; color: #64748b; font-weight: 500;">No leave requests found for this week.</td></tr>`;
        return;
    }

    leaveRequests.forEach(lr => {
        const staff = staffList.find(s => s.id === lr.staffId);
        const shift = shiftList.find(s => s.id === lr.shiftId);

        const tr = document.createElement('tr');

        // Staff Cell
        const tdStaff = document.createElement('td');
        tdStaff.className = 'staff-cell';
        if (staff) {
            const fullName = staff.fullName || 'Unknown';
            const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
            const posInfo = staff.position ? `<span class="staff-position">(${staff.position.name})</span>` : '';
            tdStaff.innerHTML = `
                <div class="staff-info-wrapper">
                    <div class="staff-avatar">${initials}</div>
                    <div class="staff-details">
                        <div class="staff-name" style="font-weight: 700;">
                            ${fullName} <span class="staff-code" style="font-weight: normal; margin-left: 6px;">${staff.code || staff.id.substring(0, 8)}</span>
                        </div>
                        <div class="staff-meta">
                            ${posInfo}
                        </div>
                    </div>
                </div>
            `;
        } else {
            tdStaff.textContent = lr.staffId.substring(0, 8);
        }
        tr.appendChild(tdStaff);

        // Leave Kind
        const tdKind = document.createElement('td');
        tdKind.innerHTML = renderLeaveKind(lr.leaveKind);
        tr.appendChild(tdKind);

        // Leave Type
        const tdType = document.createElement('td');
        tdType.innerHTML = renderLeaveType(lr.leaveType);
        tr.appendChild(tdType);

        // Start Date
        const tdStart = document.createElement('td');
        tdStart.textContent = lr.startDate || 'N/A';
        tr.appendChild(tdStart);

        // End Date
        const tdEnd = document.createElement('td');
        tdEnd.textContent = lr.endDate || 'N/A';
        tr.appendChild(tdEnd);

        // Shift Date
        const tdShiftDate = document.createElement('td');
        tdShiftDate.textContent = lr.shiftDate || 'N/A';
        tr.appendChild(tdShiftDate);

        // Shift Info
        const tdShiftInfo = document.createElement('td');
        if (shift) {
            const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
            tdShiftInfo.textContent = shift.name ? `${shift.name} (${formatTime(shift.startTime)}-${formatTime(shift.endTime)})` : `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
        } else {
            tdShiftInfo.textContent = 'N/A';
        }
        tr.appendChild(tdShiftInfo);

        // Reason
        const tdReason = document.createElement('td');
        tdReason.textContent = lr.reason || 'N/A';
        tdReason.style.maxWidth = '150px';
        tdReason.style.overflow = 'hidden';
        tdReason.style.textOverflow = 'ellipsis';
        tdReason.style.whiteSpace = 'nowrap';
        tr.appendChild(tdReason);

        // Status
        const tdStatus = document.createElement('td');
        tdStatus.innerHTML = renderApproveStatus(lr.status);
        tr.appendChild(tdStatus);

        // Action
        const tdAction = document.createElement('td');
        const btnDetails = document.createElement('button');
        btnDetails.className = 'btn btn-outline btn-sm';
        btnDetails.textContent = 'Details';
        btnDetails.addEventListener('click', () => {
            openLeaveRequestDetailModal(lr);
        });
        tdAction.appendChild(btnDetails);
        tr.appendChild(tdAction);

        tableBody.appendChild(tr);
    });
}

async function fetchAndRenderLeaveGrid(plan) {
    if (!plan && currentBranchPlan) {
        plan = currentBranchPlan;
    } else if (plan) {
        currentBranchPlan = plan;
    }
    if (!plan) return;

    try {
        const leaveRequests = await fetchLeaveRequests();
        cachedLeaveRequests = leaveRequests;

        const mappedStaffList = plan.staffList.map(staff => {
            const staffLeaves = leaveRequests.filter(lr => lr.staffId === staff.id);
            const unavailableShifts = staffLeaves.map(lr => {
                const shift = plan.shiftList.find(s => s.id === lr.shiftId) || null;
                return {
                    id: lr.id,
                    staffId: lr.staffId,
                    shiftId: lr.shiftId,
                    shift: shift,
                    leaveKind: lr.leaveKind,
                    startDate: lr.startDate,
                    endDate: lr.endDate,
                    shiftDate: lr.shiftDate,
                    status: lr.status,
                    reason: lr.reason,
                    leaveType: lr.leaveType
                };
            });
            return {
                ...staff,
                unavailableShifts: unavailableShifts
            };
        });

        const gridPlan = {
            ...plan,
            staffList: mappedStaffList
        };

        renderLeaveGrid(gridPlan);
        renderLeaveRequestTable(leaveRequests, plan.staffList, plan.shiftList);
    } catch (err) {
        console.error('Error rendering leave requests:', err);
        showToast('Error rendering leave requests: ' + err.message, 'error');
    }
}

function openLeaveRequestDetailModal(lr) {
    selectedLeaveRequestId = lr.id;

    const staff = currentBranchPlan?.staffList.find(s => s.id === lr.staffId);
    const fullName = staff ? staff.fullName : 'Unknown';
    const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

    document.getElementById('leaveDetailAvatar').textContent = initials;
    document.getElementById('leaveDetailStaffName').textContent = fullName;
    document.getElementById('leaveDetailStaffCode').textContent = `Staff Code: ${staff?.code || lr.staffId.substring(0, 8)}`;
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

        const shift = lr.shift || currentBranchPlan?.shiftList.find(s => s.id === lr.shiftId);
        if (shift) {
            const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
            document.getElementById('leaveDetailShiftInfo').textContent = shift.name ? `${shift.name} (${formatTime(shift.startTime)}-${formatTime(shift.endTime)})` : `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
        } else {
            document.getElementById('leaveDetailShiftInfo').textContent = 'N/A';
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

    const approveBtn = document.getElementById('leaveApproveBtn');
    const rejectBtn = document.getElementById('leaveRejectBtn');
    if (status === 'N') {
        approveBtn.style.display = 'block';
        rejectBtn.style.display = 'block';
    } else {
        approveBtn.style.display = 'none';
        rejectBtn.style.display = 'none';
    }

    document.getElementById('leaveRequestDetailModal').classList.add('show');
}

function renderUnassigned(assignments) {
    unassignedList.innerHTML = '';
    if (assignments.length === 0) {
        unassignedList.innerHTML = '<p class="empty-state">No unassigned shifts.</p>';
        return;
    }

    assignments.forEach(assignment => {
        unassignedList.appendChild(createShiftCard(assignment));
    });
}

function createShiftCard(assignment) {
    const div = document.createElement('div');
    div.className = 'shift-card';

    if (assignment.workDate) {
        const dateSpan = document.createElement('span');
        dateSpan.className = 'shift-date';
        dateSpan.textContent = formatDate(assignment.workDate);
        div.appendChild(dateSpan);
    }

    const timeSpan = document.createElement('span');
    timeSpan.className = 'shift-time';

    const shift = assignment.shift;

    // Time format e.g. "08:00:00" -> "08:00"
    const formatTime = (timeStr) => {
        if (!timeStr) return '';
        return timeStr.substring(0, 5);
    };

    const start = shift ? formatTime(shift.startTime) : '';
    const end = shift ? formatTime(shift.endTime) : '';

    timeSpan.textContent = start && end ? `${start} - ${end}` : (shift?.name || 'Unknown Shift');

    const zoneSpan = document.createElement('span');
    zoneSpan.className = 'shift-zone';
    zoneSpan.textContent = assignment.zone ? assignment.zone.name : '';

    div.appendChild(timeSpan);
    if (assignment.zone) div.appendChild(zoneSpan);

    if (assignment.requirement) {
        const position = cachedPositions.find(p => p.id === assignment.requirement.positionId);
        if (position) {
            const posSpan = document.createElement('span');
            posSpan.className = 'shift-position';
            posSpan.style.fontSize = '0.7rem';
            posSpan.style.display = 'block';
            posSpan.style.opacity = '0.8';
            posSpan.textContent = `[${position.name}]`;
            div.appendChild(posSpan);
        }
    }

    return div;
}

function createLeaveCard(unavailable, shiftList) {
    const div = document.createElement('div');
    div.className = 'shift-card leave-card';
    div.style.cursor = 'pointer';

    const status = (unavailable.status || 'N').toUpperCase();
    if (status === 'N') {
        div.style.borderLeftColor = '#f59e0b';
    } else if (status === 'R' || status === 'D' || status === 'C' || status === 'F') {
        div.style.borderLeftColor = '#94a3b8';
        div.style.opacity = '0.65';
    } else {
        div.style.borderLeftColor = '#ef4444';
    }

    const typeSpan = document.createElement('span');
    typeSpan.className = 'shift-time';
    typeSpan.textContent = 'OFF: ' + (unavailable.leaveKind || 'LEAVE');
    div.appendChild(typeSpan);

    const shift = unavailable.shift || (unavailable.shiftId && shiftList ? shiftList.find(s => s.id === unavailable.shiftId) : null);
    if (shift) {
        const detailSpan = document.createElement('span');
        detailSpan.className = 'shift-zone';
        if (status === 'N') {
            detailSpan.style.color = '#d97706';
        } else if (status === 'R' || status === 'D') {
            detailSpan.style.color = '#64748b';
        } else {
            detailSpan.style.color = '#ef4444';
        }

        const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
        let timeInfo = '';
        if (shift.name) {
            timeInfo = `${shift.name}`;
        } else if (shift.startTime && shift.endTime) {
            timeInfo = `${formatTime(shift.startTime)}-${formatTime(shift.endTime)}`;
        } else {
            timeInfo = 'Unknown Shift';
        }

        detailSpan.textContent = `${timeInfo}`;
        div.appendChild(detailSpan);
    }

    const statusDiv = document.createElement('div');
    statusDiv.className = 'mt-1';
    statusDiv.style.fontSize = '0.7rem';
    statusDiv.innerHTML = renderApproveStatus(status);
    div.appendChild(statusDiv);

    div.onclick = (e) => {
        e.stopPropagation();
        openLeaveRequestDetailModal(unavailable);
    };

    return div;
}

function renderStaffTable(staffList) {
    const tableBody = document.getElementById('staffTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (!staffList || staffList.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="empty-state">No staff data available.</td></tr>';
        return;
    }

    staffList.forEach(staff => {
        const tr = document.createElement('tr');

        const codeTd = document.createElement('td');
        codeTd.textContent = staff.code || (staff.id ? staff.id.substring(0, 8) : 'N/A');

        const nameTd = document.createElement('td');
        nameTd.textContent = staff.fullName || 'Unknown';

        const positionTd = document.createElement('td');
        positionTd.textContent = staff.positionName || 'N/A';

        const emailTd = document.createElement('td');
        emailTd.textContent = staff.email || 'N/A';

        const statusTd = document.createElement('td');
        statusTd.innerHTML = renderActiveStatusBadge(staff.status);

        const actionsTd = document.createElement('td');
        actionsTd.className = 'cell-actions';

        const detailsBtn = createDetailButton(() => fetchStaffDetails(staff.id));
        const editBtn = createEditButton(() => editStaff(staff.id));
        const contractsBtn = createOutlineButton("Contracts", () => manageContracts(staff.id, staff.fullName));
        const deleteBtn = createDeleteButton(() => deleteStaff(staff.id));

        actionsTd.appendChild(detailsBtn);
        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(contractsBtn);
        actionsTd.appendChild(deleteBtn);

        tr.appendChild(codeTd);
        tr.appendChild(nameTd);
        tr.appendChild(positionTd);
        tr.appendChild(emailTd);
        tr.appendChild(statusTd);
        tr.appendChild(actionsTd);
        tableBody.appendChild(tr);
    });
}

async function fetchCommonShifts(page = 0) {
    const branchId = getBranchId();
    if (!branchId) return;
    currentShiftPage = page;

    try {
        const res = await getAllShiftsWithFilterApi({
            branchId,
            code: document.getElementById('filterShiftCode').value,
            name: document.getElementById('filterShiftName').value,
            type: document.getElementById('filterShiftType').value,
            status: document.getElementById('filterShiftStatus').value,
        }, {
            page: currentShiftPage,
            size: currentShiftSize,
            sort: ["createdAt,desc"]
        })

        if (res.ok) {
            const response = await res.json();
            const pageData = response.data;
            if (pageData && pageData.content) {
                cachedShifts = pageData.content;
                renderShiftsTable(pageData.content);
                renderShiftsPagination(pageData);
            } else {
                cachedShifts.clear();
                renderShiftsTable([]);
            }
        } else {
            console.error('Failed to fetch shifts from common-service');
        }
    } catch (err) {
        console.error('Error fetching common shifts:', err);
    }
}

async function fetchCommonZones(page = 0) {
    const branchId = getBranchId();
    if (!branchId) return;
    currentZonePage = page;

    try {
        const res = await getAllZonesWithFilterApi({
            branchId,
            code: document.getElementById('filterZoneCode').value,
            name: document.getElementById('filterZoneName').value,
            status: document.getElementById('filterZoneStatus').value,
        }, {
            page: page,
            size: currentZoneSize,
            sort: ["createdAt,desc"]
        })
        if (res.ok) {
            const response = await res.json();
            const pageData = response.data;
            if (pageData && pageData.content) {
                cachedZones = pageData.content;
                renderZonesTable(pageData.content);
                renderZonesPagination(pageData);
            } else {
                cachedZones.clear();
                renderZonesTable([]);
            }
        } else {
            console.error('Failed to fetch zones from common-service');
        }
    } catch (err) {
        console.error('Error fetching common zones:', err);
    }
}

async function fetchCommonSkills(page = 0) {
    currentSkillPage = page;

    // Build filter query
    try {
        const res = await getAllSkillsWithFilterApi({
            code: document.getElementById('filterSkillCode').value,
            name: document.getElementById('filterSkillName').value,
            status: document.getElementById('filterSkillStatus').value,
        }, {
            page, size: currentSkillSize, sort: ["createdAt,DESC"]
        })

        if (res.ok) {
            const response = await res.json();
            const pageData = response.data;
            if (pageData && pageData.content) {
                cachedSkills = pageData.content;
                renderSkillsTable(pageData.content);
                renderSkillsPagination(pageData);
            } else {
                cachedSkills.clear();
                renderSkillsTable([]);
            }
        } else {
            console.error('Failed to fetch skills from common-service');
        }
    } catch (err) {
        console.error('Error fetching common skills:', err);
    }
}

async function fetchCommonStaffs(page = 0) {
    const branchId = getBranchId();
    if (!branchId) return;
    currentStaffPage = page;
    try {
        const res = await getAllStaffsWithFilterApi({
            branchId,
            code: document.getElementById('filterStaffCode').value,
            fullName: document.getElementById('filterStaffName').value,
            email: document.getElementById('filterStaffEmail').value,
            phone: document.getElementById('filterStaffPhone').value,
            status: document.getElementById('filterStaffStatus').value,
            positionId: document.getElementById('filterStaffPosition').value,
        }, {
            page: page,
            size: currentStaffSize,
            sort: ["createdAt,DESC"]
        })

        if (res.ok) {
            const response = await res.json();
            renderStaffTable(response.data.content);
            renderStaffPagination(response.data);
        } else {
            showToast('Failed to fetch staffs from common-service', "error");
        }
    } catch (err) {
        console.error('Error fetching common staffs:', err);
    }
}

function renderStaffPagination(pageData) {
    renderStandardPagination('staffPagination', pageData,
        (p) => fetchCommonStaffs(p),
        (s) => { currentStaffSize = s; fetchCommonStaffs(0); },
        'staff members'
    );
}

function renderShiftsTable(shiftList) {
    const tableBody = document.getElementById('shiftsTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (!shiftList || shiftList.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="empty-state">No shift data available.</td></tr>';
        return;
    }

    shiftList.forEach(shift => {
        const tr = document.createElement('tr');

        const codeTd = document.createElement('td');
        codeTd.textContent = shift.code || (shift.id ? shift.id.substring(0, 8) : 'N/A');

        const nameTd = document.createElement('td');
        nameTd.textContent = shift.name || 'Unnamed Shift';

        const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : '';
        const timeTd = document.createElement('td');
        timeTd.textContent = `${formatTime(shift.startTime)} - ${formatTime(shift.endTime)}`;

        const breakTd = document.createElement('td');
        breakTd.textContent = shift.breakMinutes !== null ? shift.breakMinutes : '0';

        const statusTd = document.createElement('td');
        statusTd.innerHTML = renderActiveStatusBadge(shift.status);

        const actionsTd = document.createElement('td');
        actionsTd.className = 'cell-actions';

        const editBtn = createEditButton(() => editShift(shift.id));
        const deleteBtn = createDeleteButton(() => deleteShift(shift.id));

        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(deleteBtn);

        tr.appendChild(codeTd);
        tr.appendChild(nameTd);
        tr.appendChild(timeTd);
        tr.appendChild(breakTd);
        tr.appendChild(statusTd);
        tr.appendChild(actionsTd);
        tableBody.appendChild(tr);
    });
}

function renderZonesTable(zoneList) {
    const tableBody = document.getElementById('zonesTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (!zoneList || zoneList.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="empty-state">No zone data available.</td></tr>';
        return;
    }

    zoneList.forEach(zone => {
        const tr = document.createElement('tr');

        const codeTd = document.createElement('td');
        codeTd.textContent = zone.code || (zone.id ? zone.id.substring(0, 8) : 'N/A');

        const nameTd = document.createElement('td');
        nameTd.textContent = zone.name || 'Unnamed Zone';

        const parentTd = document.createElement('td');
        parentTd.textContent = zone.parentName || 'None';

        const capacityTd = document.createElement('td');
        capacityTd.textContent = zone.capacity !== null ? zone.capacity : 'N/A';

        const statusTd = document.createElement('td');
        statusTd.innerHTML = renderActiveStatusBadge(zone.status);

        const actionsTd = document.createElement('td');
        actionsTd.className = 'cell-actions';

        const editBtn = createEditButton(() => editZone(zone.id));
        const deleteBtn = createDeleteButton(() => deleteZone(zone.id));

        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(deleteBtn);

        tr.appendChild(codeTd);
        tr.appendChild(nameTd);
        tr.appendChild(parentTd);
        tr.appendChild(capacityTd);
        tr.appendChild(statusTd);
        tr.appendChild(actionsTd);
        tableBody.appendChild(tr);
    });
}

function renderSkillsTable(skillList) {
    const tableBody = document.getElementById('skillsTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (!skillList || skillList.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" class="empty-state">No skill data available.</td></tr>';
        return;
    }

    skillList.forEach(skill => {
        const tr = document.createElement('tr');

        const codeTd = document.createElement('td');
        codeTd.textContent = skill.code || (skill.id ? skill.id.substring(0, 8) : 'N/A');

        const nameTd = document.createElement('td');
        nameTd.textContent = skill.name || 'Unnamed Skill';

        const statusTd = document.createElement('td');
        statusTd.innerHTML = renderActiveStatusBadge(skill.status);

        const createdAtTd = document.createElement('td');
        createdAtTd.textContent = renderDateTimeUS(skill.createdAt);

        const actionsTd = document.createElement('td');
        actionsTd.className = 'cell-actions';

        const editBtn = createEditButton(() => editSkill(skill.id));
        const deleteBtn = createDeleteButton(() => deleteSkill(skill.id));

        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(deleteBtn);

        tr.appendChild(codeTd);
        tr.appendChild(nameTd);
        tr.appendChild(statusTd);
        tr.appendChild(createdAtTd);
        tr.appendChild(actionsTd);

        tableBody.appendChild(tr);
    });
}

function renderSkillsPagination(pageData) {
    renderStandardPagination('skillPagination', pageData,
        (p) => fetchCommonSkills(p),
        (s) => { currentSkillSize = s; fetchCommonSkills(0); },
        'skills'
    );
}

const PREDEFINED_CONSTRAINTS = [
    { name: 'Overlapping shift', type: 'HARD', isReward: false },
    { name: 'Only one shift type per day', type: 'HARD', isReward: false },
    { name: 'Missing required skills', type: 'HARD', isReward: false },
    { name: 'At least 11 hours between 2 shifts', type: 'HARD', isReward: false },
    { name: 'No assign unavailable staff', type: 'HARD', isReward: false },
    { name: 'Maximum weekly working time', type: 'HARD', isReward: false },
    { name: 'Unassigned shift slot', type: 'HARD', isReward: false },
    { name: 'Minimum weekly working time', type: 'SOFT', isReward: false },
    { name: 'Desired shift for staff', type: 'SOFT', isReward: true },
    { name: 'Balance staff shift assignment', type: 'SOFT', isReward: false }
];

function renderAnalysis(analysis) {
    if (!constraintListBody) return;
    constraintListBody.innerHTML = '';

    if (!analysis || !analysis.constraints) {
        constraintListBody.innerHTML = '<tr><td colspan="4" class="empty-state">No analysis data available.</td></tr>';
        return;
    }

    const returnedConstraints = analysis.constraints || [];

    PREDEFINED_CONSTRAINTS.forEach(def => {
        const matchedApiC = returnedConstraints.find(c =>
            (c.name === def.name) ||
            (c.constraintRef && c.constraintRef.constraintName === def.name)
        );

        let scoreVal = '0hard/0soft';
        let isZero = true;
        let matchCount = '0';

        if (matchedApiC) {
            scoreVal = typeof matchedApiC.score === 'string' ? matchedApiC.score : `${matchedApiC.score?.hardScore || 0}hard/${matchedApiC.score?.softScore || 0}soft`;
            isZero = scoreVal === '0hard/0soft' || scoreVal === '0';
            // matchCount: check if the api returned it, else "Yes" or N/A if violated. If isZero, it's 0.
            matchCount = matchedApiC.matchCount !== undefined ? matchedApiC.matchCount : (isZero ? '0' : 'N/A');
        }

        const tr = document.createElement('tr');

        // Name column
        const tdName = document.createElement('td');
        tdName.innerHTML = `<strong>${def.name}</strong><br><small class="text-muted" style="font-size: 0.8rem; opacity: 0.7;">${def.type}</small>`;

        // Status Column
        const tdStatus = document.createElement('td');
        if (isZero) {
            tdStatus.innerHTML = '<span style="color: var(--th-success); font-weight: 500;">Satisfied ✅</span>';
        } else {
            if (def.type === 'HARD') {
                tdStatus.innerHTML = '<span style="color: var(--th-error); font-weight: 500;">Violated 🔴</span>';
            } else if (def.isReward) {
                tdStatus.innerHTML = '<span style="color: var(--th-success); font-weight: 500;">Rewarded 🟢</span>';
            } else {
                tdStatus.innerHTML = '<span style="color: var(--th-warning); font-weight: 500;">Warning ⚠️</span>';
            }
        }

        // Matches Column
        const tdMatches = document.createElement('td');
        tdMatches.textContent = matchCount;

        // Score Impact Column
        const tdScore = document.createElement('td');
        tdScore.textContent = scoreVal;
        if (!isZero) {
            if (scoreVal.includes('hard') && !scoreVal.startsWith('0hard')) {
                tdScore.className = 'score-hard';
                tdScore.style.fontWeight = 'bold';
            } else {
                tdScore.className = 'score-soft';
                tdScore.style.fontWeight = 'bold';
            }
        } else {
            tdScore.style.color = '#888';
        }

        tr.appendChild(tdName);
        tr.appendChild(tdStatus);
        tr.appendChild(tdMatches);
        tr.appendChild(tdScore);
        constraintListBody.appendChild(tr);
    });
}

async function fetchScheduleRequirements(page = 0) {
    const branchId = getBranchId();
    if (!branchId) return;

    currentRequirementPage = page;

    // Build filter query
    const zoneId = document.getElementById('filterReqZone').value;
    const shiftId = document.getElementById('filterReqShift').value;
    const dayType = document.getElementById('filterReqDayType').value;
    const minStaffCount = document.getElementById('filterReqMinStaff').value;
    const effectDateFrom = document.getElementById('filterReqEffectFrom').value;
    const effectDateTo = document.getElementById('filterReqEffectTo').value;
    const expiryDateFrom = document.getElementById('filterReqExpiryFrom').value;
    const expiryDateTo = document.getElementById('filterReqExpiryTo').value;

    let url = `${SCHEDULE_API_BASE.replace('/schedules', '')}/schedule-requirements?branchId=${branchId}&page=${page}&size=${currentRequirementSize}&sort=modifiedAt,desc&sort=createdAt,desc`;
    if (zoneId) url += `&zoneId=${encodeURIComponent(zoneId)}`;
    if (shiftId) url += `&shiftId=${encodeURIComponent(shiftId)}`;
    if (dayType) url += `&dayType=${encodeURIComponent(dayType)}`;
    if (minStaffCount) url += `&minStaffCount=${encodeURIComponent(minStaffCount)}`;
    if (effectDateFrom) url += `&effectDateFrom=${encodeURIComponent(effectDateFrom)}`;
    if (effectDateTo) url += `&effectDateTo=${encodeURIComponent(effectDateTo)}`;
    if (expiryDateFrom) url += `&expiryDateFrom=${encodeURIComponent(expiryDateFrom)}`;
    if (expiryDateTo) url += `&expiryDateTo=${encodeURIComponent(expiryDateTo)}`;

    try {
        const res = await fetch(url, {
            method: 'GET',
            headers: getHeaders()
        });
        if (res.ok) {
            const response = await res.json();
            const pageData = response.data;
            if (pageData && pageData.content) {
                renderRequirementTable(pageData.content);
                renderRequirementPagination(pageData);
            } else {
                renderRequirementTable([]);
            }
        } else {
            console.error('Failed to fetch schedule requirements:', res.status);
        }
    } catch (err) {
        console.error('Error fetching schedule requirements:', err);
    }
}

function renderRequirementTable(requirements) {
    const tableBody = document.getElementById('requirementTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (!requirements || requirements.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="11" class="empty-state">No requirement data available.</td></tr>';
        return;
    }

    requirements.forEach(req => {
        const tr = document.createElement('tr');

        const zone = cachedZones.find(z => z.id === req.zoneId);
        const shift = cachedShifts.find(s => s.id === req.shiftId);
        const position = cachedPositions.find(p => p.id === req.positionId);

        const codeTd = document.createElement('td');
        codeTd.innerHTML = `<strong>${req.code}</strong>`;

        const nameTd = document.createElement('td');
        nameTd.textContent = req.name || '-';

        const typeTd = document.createElement('td');
        typeTd.textContent = req.type || '-';

        const zoneTd = document.createElement('td');
        zoneTd.textContent = zone ? `${zone.code} (${zone.name})` : (req.zoneId ? req.zoneId.substring(0, 8) : 'No Zone');

        const shiftTd = document.createElement('td');
        shiftTd.textContent = shift ? `${shift.code} (${shift.name})` : (req.shiftId ? req.shiftId.substring(0, 8) : 'All Shifts');

        const positionTd = document.createElement('td');
        positionTd.textContent = position ? position.name : (req.positionId ? req.positionId.substring(0, 8) : 'No Position');

        const skillsTd = document.createElement('td');
        if (req.skillRequirements && req.skillRequirements.length > 0) {
            skillsTd.innerHTML = `
                <ol class="skill-list">${req.skillRequirements.map(sr => {
                const skill = cachedSkills.find(s => s.id === sr.skillId);
                const skillCode = skill ? skill.code : (sr.skillId ? sr.skillId.substring(0, 8) : 'Unknown');
                return `<li><span class="badge badge-outline">${skillCode} (${sr.minStaffCount})${sr.mandatory ? ', *' : ''}</span></li>`;
            }).join('')}</ol>
            `;
        } else {
            skillsTd.textContent = '-';
        }

        const dayTypeTd = document.createElement('td');
        dayTypeTd.textContent = req.dayType || 'All Days';

        const minStaffTd = document.createElement('td');
        minStaffTd.textContent = req.minStaffCount || '-';

        const datesTd = document.createElement('td');
        if (req.specificDate) {
            datesTd.textContent = `Date: ${req.specificDate}`;
        } else {
            const effect = req.effectDate || '-';
            const expiry = req.expiryDate || '-';
            datesTd.textContent = `${effect} to ${expiry}`;
        }

        const statusTd = document.createElement('td');
        statusTd.innerHTML = renderActiveStatusBadge(req.activeStatus);

        const actionsTd = document.createElement('td');
        actionsTd.className = 'cell-actions';

        const editBtn = createEditButton(() => openEditRequirementModal(req));
        const deleteBtn = createDeleteButton(() => deleteRequirement(req.id));

        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(deleteBtn);

        tr.appendChild(codeTd);
        tr.appendChild(nameTd);
        tr.appendChild(typeTd);
        tr.appendChild(zoneTd);
        tr.appendChild(shiftTd);
        tr.appendChild(positionTd);
        tr.appendChild(skillsTd);
        tr.appendChild(dayTypeTd);
        tr.appendChild(minStaffTd);
        tr.appendChild(datesTd);
        tr.appendChild(statusTd);
        tr.appendChild(actionsTd);

        tableBody.appendChild(tr);
    });
}

function renderRequirementPagination(pageData) {
    renderStandardPagination('requirementPagination', pageData,
        (p) => fetchScheduleRequirements(p),
        (s) => { currentRequirementSize = s; fetchScheduleRequirements(0); },
        'requirements'
    );
}

function openEditRequirementModal(req) {
    editingRequirementId = req.id;
    requirementModal.querySelector('h2').textContent = 'Update Schedule Requirement';
    populateRequirementFormSelects();

    // Field visibility
    document.getElementById('reqCodeGroup').style.display = 'flex';
    document.getElementById('reqCode').value = req.code || '';
    document.getElementById('reqCode').readOnly = true;
    document.getElementById('reqStatusGroup').style.display = 'block';

    const zone = cachedZones.find(z => z.id === req.zoneId);
    const shift = cachedShifts.find(s => s.id === req.shiftId);
    const position = cachedPositions.find(p => p.id === req.positionId);

    document.getElementById('reqName').value = req.name || '';
    document.getElementById('reqType').value = req.type || '';
    document.getElementById('reqZoneCode').value = zone ? zone.code : '';
    document.getElementById('reqShiftCode').value = shift ? shift.code : '';
    document.getElementById('reqPositionCode').value = position ? position.code : '';
    document.getElementById('reqPriority').value = req.priority || 1;
    document.getElementById('reqDayType').value = req.dayType || '';
    document.getElementById('reqMinStaff').value = req.minStaffCount;
    document.getElementById('reqSpecificDate').value = req.specificDate || '';
    document.getElementById('reqEffectDate').value = req.effectDate || '';
    document.getElementById('reqExpiryDate').value = req.expiryDate || '';
    document.getElementById('reqActiveStatus').value = req.activeStatus || 'A';
    document.getElementById('reqDescription').value = req.description || '';

    // Handle specific date row visibility
    document.getElementById('reqSpecificDateRow').style.display = req.dayType === 'SPECIFIC_DATE' ? 'flex' : 'none';

    // Clear and fill skills
    skillReqList.innerHTML = '';
    if (req.skillRequirements) {
        req.skillRequirements.forEach(sr => {
            const skill = cachedSkills.find(s => s.id === sr.skillId);
            const skillCode = skill ? skill.code : '';
            addSkillReqRowWithData(skillCode, sr.mandatory);
        });
    }

    requirementModal.classList.add('show');
}

function addSkillReqRowWithData(skillCode, mandatory) {
    const row = document.createElement('div');
    row.className = 'skill-req-row';
    const skillOptions = cachedSkills.map(s => `<option value="${s.code}" ${s.code === skillCode ? 'selected' : ''}>${s.name}</option>`).join('');

    // <!--<input type="number" class="skill-min-staff form-control" placeholder="Min" min="0" value="${minStaff}" required title="Min Staff"> -->
    row.innerHTML = `
        <select class="skill-code form-control" required>${skillOptions}</select>
        <div class="flex-center">
            <input type="checkbox" class="skill-mandatory" ${mandatory ? 'checked' : ''} id="mand_${Date.now()}_${Math.random()}">
            <label class="ml-1 mb-0" style="font-size: 0.7rem">Mandatory</label>
        </div>
        <button type="button" class="btn btn-danger btn-sm remove-skill-req">&times;</button>
    `;

    row.querySelector('.remove-skill-req').onclick = () => row.remove();
    skillReqList.appendChild(row);
}

// Requirement Creation Logic
function populateRequirementFormSelects() {
    const zoneSelect = document.getElementById('reqZoneCode');
    const shiftSelect = document.getElementById('reqShiftCode');
    const filterZoneSelect = document.getElementById('filterReqZone');
    const filterShiftSelect = document.getElementById('filterReqShift');

    const positionSelect = document.getElementById('reqPositionCode');
    if (positionSelect) {
        positionSelect.innerHTML = '<option value="">Any Position</option>' + cachedPositions.map(p => `<option value="${p.code}">${p.name}</option>`).join('');
    }

    if (zoneSelect && shiftSelect) {
        zoneSelect.innerHTML = '<option value="">Select Zone</option>' + cachedZones.map(z => `<option value="${z.code}">${z.name} (${z.code})</option>`).join('');
        shiftSelect.innerHTML = '<option value="">Select Shift</option>' + cachedShifts.map(s => `<option value="${s.code}">${s.name} (${s.code})</option>`).join('');
    }

    if (filterZoneSelect && filterShiftSelect) {
        filterZoneSelect.innerHTML = '<option value="">All Zones</option>' + cachedZones.map(z => `<option value="${z.id}">${z.name} (${z.code})</option>`).join('');
        filterShiftSelect.innerHTML = '<option value="">All Shifts</option>' + cachedShifts.map(s => `<option value="${s.id}">${s.name} (${s.code})</option>`).join('');
    }
}

function addSkillReqRow() {
    const skillReqList = document.getElementById('skillReqList');
    if (!skillReqList) return;

    const row = document.createElement('div');
    row.className = 'skill-req-row';

    const skillOptions = cachedSkills.map(s => `<option value="${s.code}">${s.name}</option>`).join('');

    row.innerHTML = `
        <select class="skill-code form-control" required>${skillOptions}</select>
        <input type="number" class="skill-min-staff form-control" placeholder="Min" min="0" value="1" required title="Min Staff">
        <div class="flex-center">
            <input type="checkbox" class="skill-mandatory" checked id="mand_${Date.now()}">
            <label class="ml-1 mb-0" style="font-size: 0.7rem">Mandatory</label>
        </div>
        <button type="button" class="btn btn-danger btn-sm remove-skill-req">&times;</button>
    `;

    row.querySelector('.remove-skill-req').onclick = () => row.remove();
    skillReqList.appendChild(row);
}

async function createRequirement() {
    const form = document.getElementById('requirementForm');
    const skillRows = document.querySelectorAll('.skill-req-row');

    const skillRequirements = Array.from(skillRows).map(row => ({
        skillCode: row.querySelector('.skill-code').value,
        minStaffCount: parseInt(row.querySelector('.skill-min-staff').value),
        mandatory: row.querySelector('.skill-mandatory').checked
    }));

    const payload = {
        code: document.getElementById('reqCode').value,
        name: document.getElementById('reqName').value,
        type: document.getElementById('reqType').value,
        branchCode: getBranchCode(),
        zoneCode: document.getElementById('reqZoneCode').value || null,
        shiftCode: document.getElementById('reqShiftCode').value || null,
        positionCode: document.getElementById('reqPositionCode').value || null,
        priority: parseInt(document.getElementById('reqPriority').value) || 1,
        dayType: document.getElementById('reqDayType').value || null,
        minStaffCount: parseInt(document.getElementById('reqMinStaff').value),
        specificDate: document.getElementById('reqSpecificDate').value || null,
        effectDate: document.getElementById('reqEffectDate').value,
        expiryDate: document.getElementById('reqExpiryDate').value || null,
        description: document.getElementById('reqDescription').value || null,
        skillRequirements: skillRequirements
    };

    try {
        const res = await fetch(`${SCHEDULE_API_BASE.replace('/schedules', '')}/schedule-requirements`, {
            method: 'POST',
            headers: {
                ...getHeaders(),
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            showToast('Requirement created successfully!', 'success');
            document.getElementById('requirementModal').classList.remove('show');
            form.reset();
            document.getElementById('skillReqList').innerHTML = '';
            fetchScheduleRequirements();
        } else {
            const { error } = await res.json();
            showToast(error.message || 'Failed to create requirement', 'error');
        }
    } catch (err) {
        console.error('Error creating requirement:', err);
        showToast('Connection error', 'error');
    }
}

function resetUI() {
    currentJobId = null;
    updateStatusUI('Stopped');
    scoreText.textContent = 'Score: N/A';

    // Reset Grid By Staff
    gridHeader.innerHTML = '<th rowspan="2" class="staff-header">Staff</th>';
    gridBody.innerHTML = '';
    if (staffStatsPanel) staffStatsPanel.style.display = 'none';
    if (staffStatsBody) staffStatsBody.innerHTML = '';
    const defaultStaffRadio = document.querySelector('input[name="staffGridFilter"][value="all"]');
    if (defaultStaffRadio) defaultStaffRadio.checked = true;

    // Reset Grid By Zone
    zoneGridHeaderDate.innerHTML = '<th rowspan="2" class="zone-header">Facility Zone</th>';
    zoneGridHeaderShift.innerHTML = '';
    zoneGridBody.innerHTML = '';
    if (zoneStatsPanel) zoneStatsPanel.style.display = 'none';
    if (zoneStatsBody) zoneStatsBody.innerHTML = '';
    const defaultZoneRadio = document.querySelector('input[name="zoneGridFilter"][value="all"]');
    if (defaultZoneRadio) defaultZoneRadio.checked = true;

    // Reset Grid By Leave
    leaveGridHeader.innerHTML = '<th class="staff-header">Staff</th>';
    leaveGridBody.innerHTML = '';
    const defaultRadio = document.querySelector('input[name="leaveViewMode"][value="grid"]');
    if (defaultRadio) defaultRadio.checked = true;
    const gridTable = document.getElementById('scheduleGridLeave');
    if (gridTable) gridTable.classList.remove('hidden');
    const tableContainer = document.getElementById('leaveRequestTableContainer');
    if (tableContainer) tableContainer.classList.add('hidden');
    const leaveRequestTableBody = document.getElementById('leaveRequestTableBody');
    if (leaveRequestTableBody) leaveRequestTableBody.innerHTML = '';

    // Reset Grid By Desired
    desiredGridHeader.innerHTML = '<th class="staff-header">Staff</th>';
    desiredGridBody.innerHTML = '';
    const defaultDesiredRadio = document.querySelector('input[name="desiredViewMode"][value="grid"]');
    if (defaultDesiredRadio) defaultDesiredRadio.checked = true;
    const gridDesiredTable = document.getElementById('scheduleGridDesired');
    if (gridDesiredTable) gridDesiredTable.classList.remove('hidden');
    const desiredTableContainer = document.getElementById('desiredRequestTableContainer');
    if (desiredTableContainer) desiredTableContainer.classList.add('hidden');
    const desiredRequestTableBody = document.getElementById('desiredRequestTableBody');
    if (desiredRequestTableBody) desiredRequestTableBody.innerHTML = '';

    // Reset Unassigned
    unassignedList.innerHTML = '<p class="empty-state">No unassigned shifts.</p>';

    // Reset Search
    if (staffSearchInput) staffSearchInput.value = '';

    // Reset AnalysisI
    analysisResult.classList.add('hidden');
    if (constraintListBody) constraintListBody.innerHTML = '';

    // Keep static data (Staff, Shifts, Zones, Requirements) and branch validation
}

function updateWeekDisplay() {
    if (!currentWeekStart) return;

    const weekEnd = new Date(currentWeekStart);
    weekEnd.setDate(currentWeekStart.getDate() + 6);

    const options = { day: 'numeric', month: 'short' };
    const startStr = currentWeekStart.toLocaleDateString('en-GB', options);
    const endStr = weekEnd.toLocaleDateString('en-GB', options);
    const yearStr = currentWeekStart.getFullYear();

    weekDisplay.textContent = `${startStr} - ${endStr} ${yearStr}`;
}

function syncWeekDates() {
    const weekEnd = new Date(currentWeekStart);
    weekEnd.setDate(currentWeekStart.getDate() + 6);

    document.getElementById('weekStart').valueAsDate = currentWeekStart;
    document.getElementById('weekEnd').valueAsDate = weekEnd;
    updateWeekDisplay();
    fetchBranchSchedule();
}

// Helpers

function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    toastContainer.appendChild(toast);

    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);

    // Remove after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/**
 * Hiển thị popup xác nhận tùy chỉnh chuẩn style thay thế cho window.confirm
 * @param {string} message Thông báo hiển thị
 * @param {object} options Các tùy chọn: title, confirmText, cancelText, type ('danger', 'warning', 'info')
 * @returns {Promise<boolean>} Trả về true nếu người dùng chọn Xác nhận, ngược lại trả về false
 */
function showConfirmPopup(message, options = {}) {
    return new Promise((resolve) => {
        const title = options.title || 'Xác nhận hành động';
        const confirmText = options.confirmText || 'Xác nhận';
        const cancelText = options.cancelText || 'Hủy';
        const type = options.type || 'danger'; // 'danger', 'warning', 'info'
        
        let iconName = 'alert-triangle';
        let iconClass = 'confirm-icon-danger';
        let btnClass = 'btn-danger';
        
        if (type === 'warning') {
            iconName = 'alert-circle';
            iconClass = 'confirm-icon-warning';
            btnClass = 'btn-primary'; // Using btn-primary for styling warning/edit actions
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


async function createSkill() {
    const form = document.getElementById('skillForm');
    try {
        const res = await createSkillApi({
            code: document.getElementById('skillCode').value,
            name: document.getElementById('skillName').value,
            description: document.getElementById('skillDescription').value
        });

        if (res.ok) {
            showToast('Skill created successfully!', 'success');
            document.getElementById('skillModal').classList.remove('show');
            form.reset();
            fetchCommonSkills(); // Refresh the list
        } else {
            const { error } = await res.json();
            showToast(error.message || 'Failed to create skill', 'error');
        }
    } catch (err) {
        console.error('Error creating skill:', err);
        showToast('Connection error', 'error');
    }
}

async function updateRequirement(id) {
    const form = document.getElementById('requirementForm');
    const skillRows = document.querySelectorAll('.skill-req-row');

    const skillRequirements = Array.from(skillRows).map(row => ({
        skillCode: row.querySelector('.skill-code').value,
        minStaffCount: parseInt(row.querySelector('.skill-min-staff').value),
        mandatory: row.querySelector('.skill-mandatory').checked
    }));

    const payload = {
        name: document.getElementById('reqName').value,
        type: document.getElementById('reqType').value,
        zoneCode: document.getElementById('reqZoneCode').value || null,
        shiftCode: document.getElementById('reqShiftCode').value || null,
        positionCode: document.getElementById('reqPositionCode').value || null,
        priority: parseInt(document.getElementById('reqPriority').value) || 1,
        dayType: document.getElementById('reqDayType').value || null,
        minStaffCount: parseInt(document.getElementById('reqMinStaff').value),
        specificDate: document.getElementById('reqSpecificDate').value || null,
        effectDate: document.getElementById('reqEffectDate').value,
        expiryDate: document.getElementById('reqExpiryDate').value || null,
        activeStatus: document.getElementById('reqActiveStatus').value,
        description: document.getElementById('reqDescription').value || null,
        skillRequirements: skillRequirements
    };

    try {
        const res = await fetch(`${SCHEDULE_API_BASE.replace('/schedules', '')}/schedule-requirements/${id}`, {
            method: 'PUT',
            headers: {
                ...getHeaders(),
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            showToast('Requirement updated successfully!', 'success');
            document.getElementById('requirementModal').classList.remove('show');
            form.reset();
            document.getElementById('skillReqList').innerHTML = '';
            editingRequirementId = null;
            fetchScheduleRequirements(currentRequirementPage);
        } else {
            const { error } = await res.json();
            showToast(error.message || 'Failed to update requirement', 'error');
        }
    } catch (err) {
        console.error('Error updating requirement:', err);
        showToast('Connection error', 'error');
    }
}

async function deleteRequirement(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa yêu cầu phân công này không?', {
        title: 'Xác nhận xóa yêu cầu',
        confirmText: 'Xóa',
        cancelText: 'Hủy',
        type: 'danger'
    })) return;

    try {
        const res = await fetch(`${SCHEDULE_API_BASE.replace('/schedules', '')}/schedule-requirements/${id}`, {
            method: 'DELETE',
            headers: getHeaders()
        });

        if (res.ok) {
            showToast('Requirement deleted successfully!', 'success');
            fetchScheduleRequirements(currentRequirementPage);
        } else {
            const { error } = await res.json();
            showToast(error.message || 'Failed to delete requirement', 'error');
        }
    } catch (err) {
        console.error('Error deleting requirement:', err);
        showToast('Connection error', 'error');
    }
}

// -------------------------------------------------------------
// Helper Functions for Statistics
// -------------------------------------------------------------
function createDetailButton(clickEventHandler) {
    const detailBtn = document.createElement('button');
    detailBtn.className = 'btn btn-secondary btn-sm';
    detailBtn.textContent = "Details";
    detailBtn.onclick = clickEventHandler;
    return detailBtn;
}

// Pagination Helpers
function createPaginationButton(content, disabled, onClick) {
    const btn = document.createElement('button');
    btn.className = 'page-btn';
    btn.innerHTML = content;
    btn.disabled = disabled;
    btn.onclick = onClick;
    return btn;
}

function renderStandardPagination(containerId, pageData, onPageChange, onSizeChange, resourceName) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    const { totalPages, number, totalElements, size } = pageData;
    if (totalElements === 0) return;

    // Navigation Group
    const navGroup = document.createElement('div');
    navGroup.className = 'pagination-nav';

    // First, Prev
    navGroup.appendChild(createPaginationButton('<<', number === 0, () => onPageChange(0)));
    navGroup.appendChild(createPaginationButton('<', number === 0, () => onPageChange(number - 1)));

    // Info
    const info = document.createElement('span');
    info.className = 'page-info';
    info.textContent = `Page ${number + 1} of ${totalPages || 1} (${totalElements} ${resourceName})`;
    navGroup.appendChild(info);

    // Next, Last
    navGroup.appendChild(createPaginationButton('>', number >= (totalPages - 1) || totalPages === 0, () => onPageChange(number + 1)));
    navGroup.appendChild(createPaginationButton('>>', number >= (totalPages - 1) || totalPages === 0, () => onPageChange(totalPages - 1)));

    container.appendChild(navGroup);

    // Size Group
    const sizeGroup = document.createElement('div');
    sizeGroup.className = 'pagination-size';
    sizeGroup.innerHTML = `<label>Items per page:</label>`;
    const select = document.createElement('select');
    select.className = 'form-control size-select';
    [5, 10, 20, 50, 100, 500, 1000].forEach(s => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = s;
        if (s === size) opt.selected = true;
        select.appendChild(opt);
    });
    select.onchange = (e) => onSizeChange(parseInt(e.target.value));
    sizeGroup.appendChild(select);
    container.appendChild(sizeGroup);
}

function createEditButton(clickEventHandler) {
    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-outline btn-sm';
    editBtn.innerHTML = '&#9998; Edit';
    editBtn.onclick = (event) => clickEventHandler(event);
    return editBtn;
}

function createDeleteButton(clickEventHandler) {
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-danger btn-sm';
    deleteBtn.innerHTML = '&times; Delete';
    deleteBtn.onclick = (event) => clickEventHandler(event);
    return deleteBtn;
}

function createOutlineButton(label, clickEventHandler) {
    const outlineBtn = document.createElement('button');
    outlineBtn.className = 'btn btn-outline btn-sm';
    outlineBtn.textContent = label;
    outlineBtn.onclick = (event) => clickEventHandler(event);
    return outlineBtn;
}

function renderDateTimeUS(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

function renderActiveStatus(status) {
    switch (status) {
        case "A":
            return "Hoạt động";
        case "D":
            return "Ngừng hoạt động";
        default:
            return "-";
    }
}

function renderActiveStatusBadge(status) {
    let statusLabel = "";
    let statusClass = "";
    switch (status) {
        case "A":
            statusLabel = "Hoạt động";
            statusClass = "badge-success";
            break;
        case "D":
            statusLabel = "Ngừng hoạt động";
            statusClass = "badge-error";
            break;
        default:
            return "-";
    }
    return `<span class="badge ${statusClass}">${statusLabel}</span>`;
}

function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const parts = timeStr.split(':');
    return parseInt(parts[0]) * 60 + parseInt(parts[1]);
}

function calculateShiftDuration(shift) {
    if (!shift || !shift.startTime || !shift.endTime) return 0;
    let startMin = timeToMinutes(shift.startTime);
    let endMin = timeToMinutes(shift.endTime);
    if (endMin <= startMin) endMin += 24 * 60;
    return endMin - startMin;
}

function checkShiftOverlap(shift1, shift2) {
    let s1 = timeToMinutes(shift1.startTime);
    let e1 = timeToMinutes(shift1.endTime);
    if (e1 <= s1) e1 += 24 * 60;

    let s2 = timeToMinutes(shift2.startTime);
    let e2 = timeToMinutes(shift2.endTime);
    if (e2 <= s2) e2 += 24 * 60;

    return Math.max(s1, s2) < Math.min(e1, e2);
}

function getDayTypeStr(dateStr) {
    const d = new Date(dateStr);
    const day = d.getDay(); // 0 = Sunday, 6 = Saturday
    if (day === 0 || day === 6) return 'WEEKEND';
    return 'WEEKDAY';
}

async function fetchStaffDetails(staffId) {
    const staffDetailsModal = document.getElementById('staffDetailsModal');
    const content = document.getElementById('staffDetailsContent');

    staffDetailsModal.classList.add('show');
    content.innerHTML = '<div class="text-center p-5"><p>Loading staff details...</p></div>';

    try {
        const res = await getStaffByIdApi(staffId);
        if (res.ok) {
            const response = await res.json();
            renderStaffDetails(response.data);
        } else {
            content.innerHTML = '<p class="text-error">Failed to load staff details.</p>';
        }
    } catch (err) {
        content.innerHTML = '<p class="text-error">Error: ' + err.message + '</p>';
    }
}

function renderStaffDetails(staff) {
    const content = document.getElementById('staffDetailsContent');
    if (!content) return;

    content.innerHTML = `
        <div class="staff-details-wrapper">
            <!-- Header Section -->
            <div class="staff-profile-header mb-4">
                <div class="profile-main">
                    <div class="profile-avatar">
                        ${staff.fullName.charAt(0)}
                    </div>
                    <div class="profile-info">
                        <h2 class="profile-name">${staff.fullName}</h2>
                        <div class="profile-meta">
                            <span class="profile-code">ID: ${staff.code}</span>
                            <span class="badge badge-primary">${staff.position ? staff.position.name : 'No Position'}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="details-grid">
                <!-- Left Column: Personal & Work Info -->
                <div class="details-column main-info">
                    <div class="details-card mb-4">
                        <h3 class="card-title">General Information</h3>
                        <div class="info-grid">
                            <div class="info-item">
                                <label>Email Address</label>
                                <p>${staff.email || 'N/A'}</p>
                            </div>
                            <div class="info-item">
                                <label>Phone Number</label>
                                <p>${staff.phone || 'N/A'}</p>
                            </div>
                            <div class="info-item">
                                <label>Gender</label>
                                <p>${staff.gender || 'N/A'}</p>
                            </div>
                            <div class="info-item">
                                <label>Date of Birth</label>
                                <p>${staff.dateOfBirth || 'N/A'}</p>
                            </div>
                            <div class="info-item full-width">
                                <label>Current Address</label>
                                <p>${staff.address || 'N/A'}</p>
                            </div>
                        </div>
                    </div>

                    <div class="details-card">
                        <h3 class="card-title">Work & Capabilities</h3>
                        <div class="info-grid">
                            <div class="info-item">
                                <label>Assigned Branch</label>
                                <p>${staff.branch ? staff.branch.name : 'N/A'}</p>
                            </div>
                            <div class="info-item">
                                <label>Primary Position</label>
                                <p>${staff.position ? staff.position.name : 'N/A'}</p>
                            </div>
                            <div class="info-item full-width">
                                <label>Skills & Competencies</label>
                                <div class="skill-tags mt-2">
                                    ${staff.skills && staff.skills.length > 0
            ? staff.skills.map(s => `<span class="skill-tag">${s.name}</span>`).join('')
            : '<span class="text-muted">No skills assigned</span>'}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right Column: Contracts -->
                <div class="details-column contract-info">
                    <div class="details-card">
                        <h3 class="card-title">Employment Contracts</h3>
                        <div class="contract-list">
                            ${staff.contracts && staff.contracts.length > 0
            ? staff.contracts.map(c => `
                                    <div class="contract-card">
                                        <div class="contract-type">${c.contractType}</div>
                                        <div class="contract-period">
                                            <span>${c.effectiveFrom}</span>
                                            ${c.effectiveTo ? `<i class="mx-1">→</i> <span>${c.effectiveTo}</span>` : '<span class="ml-1">(Permanent)</span>'}
                                        </div>
                                        <div class="contract-hours">
                                            <strong>Weekly Hours:</strong> ${c.minHoursPerWeek} - ${c.maxHoursPerWeek}h
                                        </div>
                                    </div>
                                `).join('')
            : '<div class="empty-state">No active contracts found</div>'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

async function fetchCommonPositions(page = 0) {
    currentPositionPage = page;

    // Build filter query
    const code = document.getElementById('filterPositionCode').value;
    const name = document.getElementById('filterPositionName').value;

    try {
        const res = await getAllPositionsWithFilterApi(
            { code, name },
            { page, size: currentPositionSize, sort: ["createdAt,DESC"] }
        )
        if (res.ok) {
            const response = await res.json();
            cachedPositions = response.data.content;
            renderPositionsTable(response.data.content);
            renderPositionsPagination(response.data);
        } else {
            cachedPositions.clear();
            renderPositionsTable([]);
        }
    } catch (err) {
        console.error('Error fetching positions:', err);
    }
}

function renderPositionsTable(positions) {
    positionsTableBody.innerHTML = '';
    if (!positions || positions.length === 0) {
        positionsTableBody.innerHTML = '<tr><td colspan="5" class="empty-state">No positions found.</td></tr>';
        return;
    }

    positions.forEach(pos => {
        const tr = document.createElement('tr');
        const posCodeTd = document.createElement('td');
        posCodeTd.textContent = pos.code;

        const posNameTd = document.createElement('td');
        posNameTd.textContent = pos.name;

        const posCreatedAtTd = document.createElement('td');
        posCreatedAtTd.textContent = renderDateTimeUS(pos.createdAt);

        const posActionsTd = document.createElement('td');
        posActionsTd.className = 'cell-actions';

        posActionsTd.appendChild(createEditButton(() => editPosition(pos.id)));
        posActionsTd.appendChild(createDeleteButton(() => deletePosition(pos.id)));

        tr.appendChild(posCodeTd);
        tr.appendChild(posNameTd);
        tr.appendChild(posCreatedAtTd);
        tr.appendChild(posActionsTd);

        positionsTableBody.appendChild(tr);

        // tr.innerHTML = `
        //     <td>${pos.code}</td>
        //     <td>${pos.name}</td>
        //     <td>${renderDateTimeUS(pos.createdAt)}</td>
        //     <td class="cell-actions">
        //         ${createEditButton(() => editPosition(pos.id))}
        //         ${createDeleteButton(() => deletePosition(pos.id))}
        //     </td>
        // `;
        // positionsTableBody.appendChild(tr);
    });
}

function renderPositionsPagination(pageData) {
    renderStandardPagination('positionsPagination', pageData,
        (p) => fetchCommonPositions(p),
        (s) => { currentPositionSize = s; fetchCommonPositions(0); },
        'positions'
    );
}

function addPosSkillRow(skillData = null) {
    const posSkillList = document.getElementById('posSkillList');
    const row = document.createElement('div');
    row.className = 'skill-row';

    let options = cachedSkills.map(s => `<option value="${s.code}" ${skillData && skillData.code === s.code ? 'selected' : ''}>${s.name}</option>`).join('');

    row.innerHTML = `
        <select class="form-control pos-skill-code">
            <option value="">Select Skill</option>
            ${options}
        </select>
        <label class="mandatory-toggle">
            <input type="checkbox" class="pos-skill-mandatory" ${skillData && skillData.mandatory ? 'checked' : ''}>
            <span>Mandatory</span>
        </label>
        <button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.remove()">×</button>
    `;
    posSkillList.appendChild(row);
}

async function createPosition() {
    const code = document.getElementById('posCode').value;
    const name = document.getElementById('posName').value;
    const description = document.getElementById('posDescription').value;

    const skillRows = document.querySelectorAll('#posSkillList .skill-row');
    const skills = Array.from(skillRows).map(row => ({
        code: row.querySelector('.pos-skill-code').value,
        mandatory: row.querySelector('.pos-skill-mandatory').checked
    })).filter(s => s.code);

    try {
        const res = await createPositionApi({ code, name, description, skills })
        if (res.ok) {
            showToast('Position created successfully', 'success');
            document.getElementById('positionModal').classList.remove('show');
            fetchCommonPositions(currentPositionPage);
        } else {
            const data = await res.json();
            showToast('Failed to create: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (err) {
        showToast('Error creating position', 'error');
    }
}

async function editPosition(id) {
    try {
        const res = await getPositionByIdApi(id);
        if (res.ok) {
            const { data } = await res.json();
            editingPositionId = data.id;
            // Không sửa code field
            document.getElementById('posCode').value = data.code;
            document.getElementById('posCode').readOnly = true;

            document.getElementById('posName').value = data.name;
            document.getElementById('posDescription').value = data.description || '';
            const posSkillList = document.getElementById('posSkillList');
            posSkillList.innerHTML = '';
            if (data.skills) {
                data.skills.forEach(s => addPosSkillRow(s));
            }

            document.getElementById('positionModal').querySelector('h2').textContent = 'Edit Position';
            document.getElementById('positionModal').classList.add('show');
        }
    } catch (err) {
        showToast('Error fetching position details', 'error');
    }
}

async function updatePosition(id) {
    // const code = document.getElementById('posCode').value;
    const name = document.getElementById('posName').value;
    const description = document.getElementById('posDescription').value;

    const skillRows = document.querySelectorAll('#posSkillList .skill-row');
    const skills = Array.from(skillRows).map(row => ({
        code: row.querySelector('.pos-skill-code').value,
        mandatory: row.querySelector('.pos-skill-mandatory').checked
    })).filter(s => s.code);

    try {
        const res = await updatePositionApi(id, { name, description, skills });
        if (res.ok) {
            showToast('Position updated successfully', 'success');
            document.getElementById('positionModal').classList.remove('show');
            fetchCommonPositions(currentPositionPage);
        } else {
            const data = await res.json();
            showToast('Update failed: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (err) {
        showToast('Error updating position', 'error');
    }
}

async function deletePosition(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa vị trí công việc này không?', {
        title: 'Xác nhận xóa vị trí',
        confirmText: 'Xóa',
        cancelText: 'Hủy',
        type: 'danger'
    })) return;
    try {
        const res = await deletePositionApi(id);
        if (res.ok) {
            showToast('Position deleted', 'success');
            fetchCommonPositions(currentPositionPage);
        } else {
            showToast('Failed to delete', 'error');
        }
    } catch (err) {
        showToast('Error deleting position', 'error');
    }
}
async function editSkill(id) {
    try {
        const res = await getSkillByIdApi(id);
        if (res.ok) {
            const { data } = await res.json();
            editingSkillId = data.id;

            document.getElementById('skillCode').value = data.code;
            document.getElementById('skillCode').readOnly = true;
            document.getElementById('skillName').value = data.name;
            document.getElementById('skillDescription').value = data.description || '';

            document.getElementById('skillModal').querySelector('h2').textContent = 'Edit Skill';
            document.getElementById('skillModal').classList.add('show');
        }
    } catch (err) {
        showToast('Error fetching skill details', 'error');
    }
}

async function updateSkill(id) {
    const payload = {
        name: document.getElementById('skillName').value,
        description: document.getElementById('skillDescription').value
    };

    try {
        const res = await updateSkillApi(id, payload);

        if (res.ok) {
            showToast('Skill updated successfully!', 'success');
            document.getElementById('skillModal').classList.remove('show');
            fetchCommonSkills();
        } else {
            const { error } = await res.json();
            showToast(error.message || 'Failed to update skill', 'error');
        }
    } catch (err) {
        showToast('Error updating skill', 'error');
    }
}

async function deleteSkill(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa kỹ năng này không?', {
        title: 'Xác nhận xóa kỹ năng',
        confirmText: 'Xóa',
        cancelText: 'Hủy',
        type: 'danger'
    })) return;
    try {
        const res = await deleteSkillApi(id);
        if (res.ok) {
            showToast('Skill deleted successfully', 'success');
            fetchCommonSkills();
        } else {
            showToast('Failed to delete skill', 'error');
        }
    } catch (err) {
        showToast('Error deleting skill', 'error');
    }
}

function renderZonesPagination(pageData) {
    renderStandardPagination('zonesPagination', pageData,
        (p) => fetchCommonZones(p),
        (s) => { currentZoneSize = s; fetchCommonZones(0); },
        'zones'
    );
}

function populateZoneParentSelect(selectedId = null) {
    const zoneParent = document.getElementById('zoneParent');
    zoneParent.innerHTML = '<option value="">None</option>';
    cachedZones.forEach(z => {
        if (editingZoneId && z.id === editingZoneId) return; // Cannot be own parent
        const opt = document.createElement('option');
        opt.value = z.id;
        opt.textContent = z.name;
        if (selectedId && z.id === selectedId) opt.selected = true;
        zoneParent.appendChild(opt);
    });
}

async function createZone() {
    const branchId = getBranchId();
    const payload = {
        code: document.getElementById('zoneCode').value,
        name: document.getElementById('zoneName').value,
        parentId: document.getElementById('zoneParent').value || null,
        capacity: document.getElementById('zoneCapacity').value ? parseInt(document.getElementById('zoneCapacity').value) : null,
        description: document.getElementById('zoneDescription').value,
        branchId: branchId
    };

    try {
        const res = await createZoneApi(payload);
        if (res.ok) {
            showToast('Zone created successfully', 'success');
            document.getElementById('zoneModal').classList.remove('show');
            fetchCommonZones(currentZonePage);
        } else {
            const data = await res.json();
            showToast('Failed: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (err) {
        showToast('Error creating zone', 'error');
    }
}

async function editZone(id) {
    try {
        const res = await getZoneByIdApi(id);
        if (res.ok) {
            const { data } = await res.json();
            editingZoneId = data.id;

            document.getElementById('zoneCode').value = data.code;
            document.getElementById('zoneCode').readOnly = true;
            document.getElementById('zoneName').value = data.name;
            document.getElementById('zoneCapacity').value = data.capacity || '';
            document.getElementById('zoneDescription').value = data.description || '';
            document.getElementById('zoneStatus').value = data.status || 'A';
            document.getElementById('zoneStatusGroup').style.display = 'block';

            populateZoneParentSelect(data.parentId);

            document.getElementById('zoneModal').querySelector('h2').textContent = 'Edit Zone';
            document.getElementById('zoneModal').classList.add('show');
        }
    } catch (err) {
        showToast('Error fetching zone details', 'error');
    }
}

async function updateZone(id) {
    const branchId = getBranchId();
    const payload = {
        name: document.getElementById('zoneName').value,
        parentId: document.getElementById('zoneParent').value || null,
        capacity: document.getElementById('zoneCapacity').value ? parseInt(document.getElementById('zoneCapacity').value) : null,
        description: document.getElementById('zoneDescription').value,
        status: document.getElementById('zoneStatus').value,
        branchId: branchId
    };

    try {
        const res = await updateZoneApi(id, payload);
        if (res.ok) {
            showToast('Zone updated successfully', 'success');
            document.getElementById('zoneModal').classList.remove('show');
            fetchCommonZones(currentZonePage);
        } else {
            const data = await res.json();
            showToast('Update failed: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (err) {
        showToast('Error updating zone', 'error');
    }
}

async function deleteZone(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa khu vực này không?', {
        title: 'Xác nhận xóa khu vực',
        confirmText: 'Xóa',
        cancelText: 'Hủy',
        type: 'danger'
    })) return;
    try {
        const res = await deleteZoneApi(id);
        if (res.ok) {
            showToast('Zone deleted', 'success');
            fetchCommonZones(currentZonePage);
        } else {
            showToast('Failed to delete', 'error');
        }
    } catch (err) {
        showToast('Error deleting zone', 'error');
    }
}

function renderShiftsPagination(pageData) {
    renderStandardPagination('shiftsPagination', pageData,
        (p) => fetchCommonShifts(p),
        (s) => { currentShiftSize = s; fetchCommonShifts(0); },
        'shifts'
    );
}

function calculateDurationHours(start, end) {
    if (!start || !end) return 0;
    const [sH, sM] = start.split(':').map(Number);
    const [eH, eM] = end.split(':').map(Number);

    let diffMinutes = (eH * 60 + eM) - (sH * 60 + sM);
    if (diffMinutes < 0) diffMinutes += 24 * 60; // Cross midnight

    return (diffMinutes / 60).toFixed(2);
}

async function createShift() {
    const branchId = getBranchId();
    const startTime = document.getElementById('shiftStartTime').value;
    const endTime = document.getElementById('shiftEndTime').value;

    const payload = {
        code: document.getElementById('shiftCode').value,
        name: document.getElementById('shiftName').value,
        startTime: startTime,
        endTime: endTime,
        durationHours: calculateDurationHours(startTime, endTime),
        shiftType: document.getElementById('shiftTypeSelect').value,
        breakMinutes: document.getElementById('shiftBreak').value ? parseInt(document.getElementById('shiftBreak').value) : 0,
        colorCode: document.getElementById('shiftColor').value,
        branchId: branchId
    };

    try {
        const res = await createShiftApi(payload);
        if (res.ok) {
            showToast('Shift created successfully', 'success');
            document.getElementById('shiftModal').classList.remove('show');
            fetchCommonShifts(currentShiftPage);
        } else {
            const data = await res.json();
            showToast('Failed: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (err) {
        showToast('Error creating shift', 'error');
    }
}

async function editShift(id) {
    try {
        const res = await getShiftByIdApi(id);
        if (res.ok) {
            const { data } = await res.json();
            editingShiftId = data.id;

            document.getElementById('shiftCode').value = data.code;
            document.getElementById('shiftCode').readOnly = true;
            document.getElementById('shiftName').value = data.name;
            document.getElementById('shiftStartTime').value = data.startTime.substring(0, 5);
            document.getElementById('shiftEndTime').value = data.endTime.substring(0, 5);
            document.getElementById('shiftTypeSelect').value = data.shiftType;
            document.getElementById('shiftBreak').value = data.breakMinutes || 0;
            document.getElementById('shiftColor').value = data.colorCode || '#3b82f6';
            document.getElementById('shiftStatus').value = data.status || 'A';
            document.getElementById('shiftStatusGroup').style.display = 'block';

            document.getElementById('shiftModal').querySelector('h2').textContent = 'Edit Shift';
            document.getElementById('shiftModal').classList.add('show');
        }
    } catch (err) {
        showToast('Error fetching shift details', 'error');
    }
}

async function updateShift(id) {
    const branchId = getBranchId();
    const startTime = document.getElementById('shiftStartTime').value;
    const endTime = document.getElementById('shiftEndTime').value;

    const payload = {
        name: document.getElementById('shiftName').value,
        startTime: startTime,
        endTime: endTime,
        durationHours: calculateDurationHours(startTime, endTime),
        shiftType: document.getElementById('shiftTypeSelect').value,
        breakMinutes: document.getElementById('shiftBreak').value ? parseInt(document.getElementById('shiftBreak').value) : 0,
        colorCode: document.getElementById('shiftColor').value,
        status: document.getElementById('shiftStatus').value,
        branchId: branchId
    };

    try {
        const res = await updateShiftApi(id, payload);
        if (res.ok) {
            showToast('Shift updated successfully', 'success');
            document.getElementById('shiftModal').classList.remove('show');
            fetchCommonShifts(currentShiftPage);
        } else {
            const data = await res.json();
            showToast('Update failed: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (err) {
        showToast('Error updating shift', 'error');
    }
}

async function deleteShift(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa ca làm việc này không?', {
        title: 'Xác nhận xóa ca làm',
        confirmText: 'Xóa',
        cancelText: 'Hủy',
        type: 'danger'
    })) return;
    try {
        const res = await deleteShiftApi(id);
        if (res.ok) {
            showToast('Shift deleted', 'success');
            fetchCommonShifts(currentShiftPage);
        } else {
            showToast('Failed to delete', 'error');
        }
    } catch (err) {
        showToast('Error deleting shift', 'error');
    }
}

function populateStaffPositionSelect(selectedId = null) {
    const select = document.getElementById('staffPosition');
    const filterSelect = document.getElementById('filterStaffPosition');

    select.innerHTML = '<option value="">No Position</option>';
    filterSelect.innerHTML = '<option value="">All Positions</option>';

    cachedPositions.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.code || "UNKNOWN_CODE"} (${p.name || ''})`;
        if (selectedId && p.id === selectedId) opt.selected = true;
        select.appendChild(opt);

        const filterOpt = document.createElement('option');
        filterOpt.value = p.id;
        filterOpt.textContent = `${p.code || "UNKNOWN_CODE"} (${p.name || ''})`;
        filterSelect.appendChild(filterOpt);
    });
}

async function createStaff() {
    const branchId = getBranchId();
    const payload = {
        fullName: document.getElementById('staffFullName').value,
        fullNameNormalized: document.getElementById('staffFullNameNormalized').value,
        email: document.getElementById('staffEmail').value,
        phone: document.getElementById('staffPhone').value,
        gender: document.getElementById('staffGender').value,
        dateOfBirth: document.getElementById('staffDOB').value,
        address: document.getElementById('staffAddress').value,
        positionId: document.getElementById('staffPosition').value || null,
        branchId: branchId
    };

    try {
        const res = await createStaffApi(payload);
        if (res.ok) {
            showToast('Staff created successfully', 'success');
            document.getElementById('staffModal').classList.remove('show');
            fetchCommonStaffs(currentStaffPage);
        } else {
            const data = await res.json();
            showToast('Failed: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (err) {
        showToast('Error creating staff', 'error');
    }
}

async function editStaff(id) {
    try {
        const res = await getStaffByIdApi(id);
        if (res.ok) {
            const { data } = await res.json();
            editingStaffId = data.id;

            document.getElementById('staffFullName').value = data.fullName;
            document.getElementById('staffFullNameNormalized').value = data.fullNameNormalized || '';
            document.getElementById('staffEmail').value = data.email;
            document.getElementById('staffPhone').value = data.phone;
            document.getElementById('staffGender').value = data.gender;
            document.getElementById('staffDOB').value = data.dateOfBirth;
            document.getElementById('staffAddress').value = data.address;

            // { position: {id, code, name} }
            populateStaffPositionSelect(data.position?.id);

            document.getElementById('staffStatus').value = data.status || 'A';
            document.getElementById('staffStatusGroup').style.display = 'block';

            document.getElementById('staffModal').querySelector('h2').textContent = 'Edit Staff';
            document.getElementById('staffModal').classList.add('show');
        }
    } catch (err) {
        showToast('Error fetching staff details', 'error');
    }
}

async function updateStaff(id) {
    const branchId = getBranchId();
    const payload = {
        fullName: document.getElementById('staffFullName').value,
        email: document.getElementById('staffEmail').value,
        phone: document.getElementById('staffPhone').value,
        gender: document.getElementById('staffGender').value,
        dateOfBirth: document.getElementById('staffDOB').value,
        address: document.getElementById('staffAddress').value,
        positionId: document.getElementById('staffPosition').value || null,
        status: document.getElementById('staffStatus').value,
        branchId: branchId
    };

    try {
        const res = await updateStaffApi(id, payload);
        if (res.ok) {
            showToast('Staff updated successfully', 'success');
            document.getElementById('staffModal').classList.remove('show');
            fetchCommonStaffs(currentStaffPage);
        } else {
            const data = await res.json();
            showToast('Update failed: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (err) {
        showToast('Error updating staff', 'error');
    }
}

async function deleteStaff(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa nhân viên này không?', {
        title: 'Xác nhận xóa nhân viên',
        confirmText: 'Xóa',
        cancelText: 'Hủy',
        type: 'danger'
    })) return;
    try {
        const res = await deleteStaffApi(id);
        if (res.ok) {
            showToast('Staff deleted', 'success');
            fetchCommonStaffs(currentStaffPage);
        } else {
            showToast('Failed to delete', 'error');
        }
    } catch (err) {
        showToast('Error deleting staff', 'error');
    }
}

// CONTRACTS MANAGEMENT
async function manageContracts(staffId, staffName) {
    viewingContractStaffId = staffId;
    document.getElementById('contractStaffName').textContent = staffName;
    document.getElementById('contractsModal').classList.add('show');
    fetchStaffContracts(staffId);
}

async function fetchStaffContracts(staffId) {
    try {
        const res = await getStaffContractsApi(staffId);
        if (res.ok) {
            const response = await res.json();
            renderContractsTable(response.data.content);
        }
    } catch (err) {
        console.error('Error fetching contracts:', err);
    }
}

function renderContractsTable(contracts) {
    const tableBody = document.getElementById('contractsTableBody');
    tableBody.innerHTML = '';

    if (!contracts || contracts.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="4" class="empty-state">No contracts found</td></tr>';
        return;
    }

    contracts.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${c.contractType}</td>
            <td>${renderContractStatus(c.status)}</td>
            <td>${c.effectiveFrom} ${c.effectiveTo ? `to ${c.effectiveTo}` : '(Permanent)'}</td>
            <td>${c.minHoursPerWeek} - ${c.maxHoursPerWeek}h</td>
            <td class="cell-actions">
                <button id="editContractBtn" class="btn btn-primary btn-sm">Edit</button>
                <button id="deleteContractBtn" class="btn btn-danger btn-sm">Delete</button>
            </td>
        `;
        tableBody.appendChild(tr);

        document.getElementById("editContractBtn").addEventListener('click', (e) => editContract(c.id))
        document.getElementById("deleteContractBtn").addEventListener('click', (e) => deleteContract(c.id));
    });
}

function renderContractStatus(status) {
    switch (status) {
        case 'A':
            return 'ACTIVE';
        case 'D':
            return 'DRAFT';
        case 'P':
            return 'PENDING_SIGNATURE';
        case 'S':
            return 'SUSPENDED';
        case 'C':
            return 'COMPLETED';
        case 'T':
            return 'TERMINATED_EARLY';
        default:
            return 'N/A';
    }
}

async function createContract() {
    document.querySelector('.form-group.contract-status').innerHTML = '';

    const payload = {
        staffId: viewingContractStaffId,
        contractType: document.getElementById('contractType').value,
        effectiveFrom: document.getElementById('contractFrom').value,
        effectiveTo: document.getElementById('contractTo').value || null,
        minHoursPerWeek: parseInt(document.getElementById('contractMinHours').value),
        maxHoursPerWeek: parseInt(document.getElementById('contractMaxHours').value)
    };

    try {
        const res = await createContractApi(payload);
        if (res.ok) {
            showToast('Contract added', 'success');
            document.getElementById('contractFormModal').classList.remove('show');
            fetchStaffContracts(viewingContractStaffId);
        } else {
            const data = await res.json();
            showToast('Failed: ' + (data.message || 'Unknown error'), 'error');
        }
    } catch (err) {
        showToast('Error adding contract', 'error');
    }
}

async function editContract(id) {
    try {
        const res = await getContractByIdApi(id);
        if (res.ok) {
            const { data } = await res.json();
            editingContractId = data.id;

            document.getElementById('contractType').value = data.contractType;
            document.getElementById('contractFrom').value = data.effectiveFrom;
            document.getElementById('contractTo').value = data.effectiveTo || '';
            document.getElementById('contractMinHours').value = data.minHoursPerWeek;
            document.getElementById('contractMaxHours').value = data.maxHoursPerWeek;

            const contractStatusField = document.querySelector('.form-group.contract-status');
            contractStatusField.innerHTML = `
                <label for="contractStatus">Status</label>
                <select id="contractStatus" class="form-control">
                    <option value="D">DRAFT</option>
                    <option value="P">PENDING_SIGNATURE</option>
                    <option value="A">ACTIVE</option>
                    <option value="S">SUSPENDED</option>
                    <option value="C">COMPLETED</option>
                    <option value="T">TERMINATED_EARLY</option>
                </select>
            `;
            document.getElementById('contractStatus').value = data.status;
            document.getElementById('contractFormModal').querySelector('h2').textContent = 'Edit Contract';
            document.getElementById('contractFormModal').classList.add('show');
        }
    } catch (err) {
        showToast('Error fetching contract details', 'error');
    }
}

async function updateContract(id) {
    const payload = {
        contractType: document.getElementById('contractType').value,
        effectiveFrom: document.getElementById('contractFrom').value,
        effectiveTo: document.getElementById('contractTo').value || null,
        minHoursPerWeek: parseInt(document.getElementById('contractMinHours').value),
        maxHoursPerWeek: parseInt(document.getElementById('contractMaxHours').value),
        status: document.getElementById('contractStatus').value,
    };

    try {
        const res = await updateContractApi(id, payload);
        if (res.ok) {
            showToast('Contract updated', 'success');
            document.getElementById('contractFormModal').classList.remove('show');
            fetchStaffContracts(viewingContractStaffId);
        } else {
            const data = await res.json();
            showToast('Update failed', 'error');
        }
    } catch (err) {
        showToast('Error updating contract', 'error');
    }
}

async function deleteContract(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa hợp đồng này không?', {
        title: 'Xác nhận xóa hợp đồng',
        confirmText: 'Xóa',
        cancelText: 'Hủy',
        type: 'danger'
    })) return;
    try {
        const res = await deleteContractApi(id);
        if (res.ok) {
            showToast('Contract deleted', 'success');
            fetchStaffContracts(viewingContractStaffId);
        } else {
            showToast('Failed to delete', 'error');
        }
    } catch (err) {
        showToast('Error deleting contract', 'error');
    }
}
