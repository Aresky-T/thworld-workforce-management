const AUTH_API_BASE = 'http://127.0.0.1:8080/api/v1/auth';
const USER_API_BASE = 'http://127.0.0.1:8080/api/v1/users';
const GROUP_API_BASE = 'http://127.0.0.1:8080/api/v1/groups';
const API_CONN_API_BASE = 'http://127.0.0.1:8080/api/v1/api-connections';
const BRANCH_API_BASE = 'http://127.0.0.1:8080/api/v1/branches';
const LOCATION_API_BASE = 'http://127.0.0.1:8080/api/v1/locations';
const SHIFT_API_BASE = 'http://127.0.0.1:8080/api/v1/shifts';
const ZONE_API_BASE = 'http://127.0.0.1:8080/api/v1/zones';

// DOM Elements
const loginOverlay = document.getElementById('loginOverlay');
const adminLayout = document.getElementById('adminLayout');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');
const toastContainer = document.getElementById('toastContainer');
const navItems = document.querySelectorAll('.nav-item');
const adminPanes = document.querySelectorAll('.admin-pane');

const userTableBody = document.getElementById('userTableBody');
const userPagination = document.getElementById('userPagination');
const userSearchBtn = document.getElementById('userSearchBtn');

const groupTableBody = document.getElementById('groupTableBody');
const groupPagination = document.getElementById('groupPagination');
const groupSearchBtn = document.getElementById('groupSearchBtn');

const apiTableBody = document.getElementById('apiTableBody');
const apiPagination = document.getElementById('apiPagination');
const apiSearchBtn = document.getElementById('apiSearchBtn');

const branchTableBody = document.getElementById('branchTableBody');
const branchPagination = document.getElementById('branchPagination');
const branchSearchBtn = document.getElementById('branchSearchBtn');

// Modals
const userModal = document.getElementById('userModal');
const userForm = document.getElementById('userForm');
const openAddUserBtn = document.getElementById('openAddUserBtn');

const groupModal = document.getElementById('groupModal');
const groupForm = document.getElementById('groupForm');
const openAddGroupBtn = document.getElementById('openAddGroupBtn');

const branchModal = document.getElementById('branchModal');
const branchForm = document.getElementById('branchForm');
const openAddBranchBtn = document.getElementById('openAddBranchBtn');

const apiModal = document.getElementById('apiModal');
const apiForm = document.getElementById('apiForm');
const openAddApiBtn = document.getElementById('openAddApiBtn');

const addUserToGroupModal = document.getElementById('addUserToGroupModal');
const addUserToGroupForm = document.getElementById('addUserToGroupForm');
const openAddUserToGroupBtn = document.getElementById('openAddUserToGroupBtn');

const addApiToGroupModal = document.getElementById('addApiToGroupModal');
const addApiToGroupForm = document.getElementById('addApiToGroupForm');

const groupUsersTableBody = document.getElementById('groupUsersTableBody');
const groupApisTreeContainer = document.getElementById('groupApisTreeContainer');

// Track collapsed state for tree nodes across re-renders
const treeCollapsedKeys = new Set();

const branchShiftsTableBody = document.getElementById('branchShiftsTableBody');
const branchZonesTableBody = document.getElementById('branchZonesTableBody');

const openAddBranchShiftBtn = document.getElementById('openAddBranchShiftBtn');
const openAddBranchZoneBtn = document.getElementById('openAddBranchZoneBtn');

const branchShiftModal = document.getElementById('branchShiftModal');
const branchShiftForm = document.getElementById('branchShiftForm');

const branchZoneModal = document.getElementById('branchZoneModal');
const branchZoneForm = document.getElementById('branchZoneForm');

const locationTableBody = document.getElementById('locationTableBody');
const locationPagination = document.getElementById('locationPagination');
const locationSearchBtn = document.getElementById('locationSearchBtn');
const openAddLocationBtn = document.getElementById('openAddLocationBtn');
const locationModal = document.getElementById('locationModal');
const locationForm = document.getElementById('locationForm');

// State
let editingUserId = null;
let currentUserPage = 0;
let currentUserSize = 10;

let editingGroupId = null;
let editingGroupApis = [];
let currentGroupPage = 0;
let currentGroupSize = 10;

let editingApiId = null;
let currentApiPage = 0;
let currentApiSize = 10;

let editingBranchId = null;
let currentBranchPage = 0;
let currentBranchSize = 10;

let currentBranchShiftPage = 0;
let currentBranchShiftSize = 5;
let currentBranchZonePage = 0;
let currentBranchZoneSize = 5;

let editingShiftId = null;
let editingZoneId = null;
let cachedBranchZones = [];

let editingLocationId = null;
let currentLocationPage = 0;
let currentLocationSize = 10;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkUserSession();
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    loginForm.onsubmit = async (e) => {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        await handleLogin(username, password);
    };

    logoutBtn.onclick = handleLogout;

    // Sidebar Navigation
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetPaneId = item.getAttribute('data-pane');
            navItems.forEach(i => i.classList.remove('active'));
            adminPanes.forEach(p => p.classList.remove('active'));
            item.classList.add('active');
            document.getElementById(targetPaneId).classList.add('active');

            if (targetPaneId === 'usersPane') fetchUsers();
            if (targetPaneId === 'groupsPane') fetchGroups();
            if (targetPaneId === 'apiPane') fetchApiConnections();
            if (targetPaneId === 'branchPane') fetchBranches();
            if (targetPaneId === 'locationPane') fetchLocations();
        });
    });

    document.querySelectorAll('.modal-tab').forEach(tab => {
        tab.onclick = () => {
            const parent = tab.closest('.modal-container');
            const targetId = tab.getAttribute('data-tab');

            parent.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
            parent.querySelectorAll('.modal-tab-pane').forEach(p => p.classList.remove('active'));

            tab.classList.add('active');
            const targetPane = document.getElementById(targetId);
            if (targetPane) targetPane.classList.add('active');

            // Branch specific fetching
            if (editingBranchId) {
                if (targetId === 'branchShiftsTab') fetchBranchShifts(editingBranchId, 0);
                if (targetId === 'branchZonesTab') fetchBranchZones(editingBranchId, 0);
            }
        };
    });

    // Users Logic
    userSearchBtn.onclick = () => fetchUsers(0);
    openAddUserBtn.onclick = () => {
        editingUserId = null;
        userForm.reset();
        document.getElementById('userModalTitle').textContent = 'Tạo người dùng';
        document.getElementById('userUsername').readOnly = false;
        document.getElementById('userEmail').readOnly = false;
        document.getElementById('passwordGroup').classList.remove('hidden');
        document.getElementById('userPassword').required = true;
        document.getElementById('userStatusGroup').classList.add('hidden');
        userModal.classList.add('show');
    };
    userForm.onsubmit = async (e) => {
        e.preventDefault();
        editingUserId ? await updateUser(editingUserId) : await createUser();
    };

    // Groups Logic
    groupSearchBtn.onclick = () => fetchGroups(0);
    openAddGroupBtn.onclick = () => {
        editingGroupId = null;
        groupForm.reset();
        document.getElementById('groupModalTitle').textContent = 'Tạo nhóm quyền';
        document.getElementById('groupCode').disabled = false;
        document.getElementById('groupStatusGroup').classList.add('hidden');

        // Reset tabs
        document.getElementById('groupUsersTabBtn').classList.add('hidden');
        document.getElementById('groupApisTabBtn').classList.add('hidden');
        switchModalTab(groupModal, 'groupGeneralTab');

        groupModal.classList.add('show');
    };
    groupForm.onsubmit = async (e) => {
        e.preventDefault();
        editingGroupId ? await updateGroup(editingGroupId) : await createGroup();
    };

    openAddUserToGroupBtn.onclick = async () => {
        await populateUserSelect();
        addUserToGroupModal.classList.add('show');
    };

    addUserToGroupForm.onsubmit = async (e) => {
        e.preventDefault();
        const userId = document.getElementById('selectGroupUser').value;
        await addUserToGroup(editingGroupId, userId);
    };

    // Add API to Group modal handlers (kept for backward compatibility but hidden)
    if (addApiToGroupModal && addApiToGroupForm) {
        const filterGroupApiEndpoint = document.getElementById('filterGroupApiEndpoint');
        const filterGroupApiMethod = document.getElementById('filterGroupApiMethod');
        if (filterGroupApiEndpoint) {
            filterGroupApiEndpoint.oninput = () => {
                const ep = filterGroupApiEndpoint.value;
                const mt = filterGroupApiMethod ? filterGroupApiMethod.value : '';
                populateApiSelect(ep, mt);
            };
        }
        if (filterGroupApiMethod) {
            filterGroupApiMethod.onchange = () => {
                const ep = filterGroupApiEndpoint ? filterGroupApiEndpoint.value : '';
                const mt = filterGroupApiMethod.value;
                populateApiSelect(ep, mt);
            };
        }
    }

    // Branches Logic
    branchSearchBtn.onclick = () => fetchBranches(0);
    openAddBranchBtn.onclick = async () => {
        editingBranchId = null;
        branchForm.reset();
        document.getElementById('branchModalTitle').textContent = 'Tạo chi nhánh';
        document.getElementById('branchCode').disabled = false;
        document.getElementById('branchStatusGroup').classList.add('hidden');

        // Reset tabs
        document.getElementById('branchShiftsTabBtn').classList.add('hidden');
        document.getElementById('branchZonesTabBtn').classList.add('hidden');
        switchModalTab(branchModal, 'branchGeneralTab');

        await populateLocationSelect();
        branchModal.classList.add('show');
    };
    branchForm.onsubmit = async (e) => {
        e.preventDefault();
        editingBranchId ? await updateBranch(editingBranchId) : await createBranch();
    };

    // Sub-resource Modal triggers
    if (openAddBranchShiftBtn) {
        openAddBranchShiftBtn.onclick = () => {
            editingShiftId = null;
            branchShiftForm.reset();
            document.getElementById('branchShiftModalTitle').textContent = 'Tạo ca làm việc';
            document.getElementById('shiftCode').readOnly = false;
            document.getElementById('shiftStatusGroup').style.display = 'none';
            branchShiftModal.classList.add('show');
        };
    }
    if (branchShiftForm) {
        branchShiftForm.onsubmit = async (e) => {
            e.preventDefault();
            editingShiftId ? await updateShift(editingShiftId) : await createShift();
        };
    }

    if (openAddBranchZoneBtn) {
        openAddBranchZoneBtn.onclick = async () => {
            editingZoneId = null;
            branchZoneForm.reset();
            document.getElementById('branchZoneModalTitle').textContent = 'Tạo khu vực';
            document.getElementById('zoneCode').readOnly = false;
            document.getElementById('zoneStatusGroup').style.display = 'none';
            await populateZoneParentSelect();
            branchZoneModal.classList.add('show');
        };
    }
    if (branchZoneForm) {
        branchZoneForm.onsubmit = async (e) => {
            e.preventDefault();
            editingZoneId ? await updateZone(editingZoneId) : await createZone();
        };
    }

    // API Connections Logic
    apiSearchBtn.onclick = () => fetchApiConnections(0);
    openAddApiBtn.onclick = () => {
        editingApiId = null;
        apiForm.reset();
        document.getElementById('apiModalTitle').textContent = 'Tạo kết nối API';
        document.getElementById('apiGroupsTabBtn').classList.add('hidden');
        switchModalTab(apiModal, 'apiGeneralTab');
        apiModal.classList.add('show');
    };
    apiForm.onsubmit = async (e) => {
        e.preventDefault();
        editingApiId ? await updateApiConnection(editingApiId) : await createApiConnection();
    };

    // Close buttons for modals
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.onclick = () => {
            const modal = btn.closest('.modal-overlay');
            if (modal) modal.classList.remove('show');

            // Special reset for shared modals if needed
            if (modal === userModal) {
                document.getElementById('userUsername').readOnly = false;
                document.getElementById('userEmail').readOnly = false;
            }
        };
    });

    // Locations Logic
    if (locationSearchBtn) locationSearchBtn.onclick = () => fetchLocations(0);
    if (openAddLocationBtn) {
        openAddLocationBtn.onclick = async () => {
            editingLocationId = null;
            locationForm.reset();
            document.getElementById('locationModalTitle').textContent = 'Tạo địa điểm';
            await populateLocationParentSelect();
            locationModal.classList.add('show');
        };
    }
    if (locationForm) {
        locationForm.onsubmit = async (e) => {
            e.preventDefault();
            editingLocationId ? await updateLocation(editingLocationId) : await createLocation();
        };
    }

});

function switchModalTab(modal, tabId) {
    const tab = modal.querySelector(`.modal-tab[data-tab="${tabId}"]`);
    if (tab) tab.click();
}

// --- Authentication ---

function checkUserSession() {
    const accessToken = localStorage.getItem('accessToken');
    if (accessToken) {
        showAdminLayout();
        fetchUsers();
    } else {
        showLoginForm();
    }
}

async function handleLogin(username, password) {
    try {
        const res = await fetch(`${AUTH_API_BASE}/signin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        if (res.ok) {
            const response = await res.json();
            localStorage.setItem('accessToken', response.data);
            showToast('Đăng nhập thành công', 'success');
            showAdminLayout();
            fetchUsers();
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Đăng nhập thất bại', 'error');
        }
    } catch (err) {
        showToast('Lỗi kết nối khi đăng nhập', 'error');
    }
}

async function handleLogout() {
    try {
        await fetch(`${AUTH_API_BASE}/sign-out`, { method: 'POST', credentials: 'include' });
    } catch (err) {
        console.error('Logout error:', err);
    } finally {
        localStorage.removeItem('accessToken');
        showLoginForm();
        showToast('Đã đăng xuất', 'info');
    }
}

function showAdminLayout() {
    loginOverlay.classList.add('hidden');
    adminLayout.classList.remove('hidden');
}

function showLoginForm() {
    loginOverlay.classList.remove('hidden');
    adminLayout.classList.add('hidden');
}

function getHeaders() {
    const token = localStorage.getItem('accessToken');
    return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
}

// --- Users Management ---

async function fetchUsers(page = 0) {
    currentUserPage = page;
    const username = document.getElementById('filterUsername').value;
    const email = document.getElementById('filterEmail').value;
    const branchCode = document.getElementById('filterBranchCode').value;

    let url = `${USER_API_BASE}?page=${page}&size=${currentUserSize}&sort=createdAt,desc`;
    if (username) url += `&username=${encodeURIComponent(username)}`;
    if (email) url += `&email=${encodeURIComponent(email)}`;
    if (branchCode) url += `&branchCode=${encodeURIComponent(branchCode)}`;

    try {
        const res = await fetch(url, { headers: getHeaders() });
        if (res.ok) {
            const response = await res.json();
            renderUsersTable(response.data.content);
            renderUsersPagination(response.data);
        } else if (res.status === 401) handleLogout();
    } catch (err) { showToast('Lỗi tải danh sách người dùng', 'error'); }
}

function renderUsersTable(users) {
    userTableBody.innerHTML = '';
    if (!users || users.length === 0) {
        userTableBody.innerHTML = '<tr><td colspan="8" class="empty-state">Không tìm thấy người dùng</td></tr>';
        return;
    }
    users.forEach(user => {
        const tr = document.createElement('tr');
        const avatar = user.avatarUrl || 'https://upload.wikimedia.org/wikipedia/commons/9/99/Sample_User_Icon.png';
        tr.innerHTML = `
            <td>
                <div class="data-table-cell">
                    <img src="${avatar}" alt="avatar" class="circle-image">
                </div>
            </td>
            <td>${user.username}</td>
            <td>${user.fullName || '-'}</td>
            <td>${user.email}</td>
            <td>${user.phone || '-'}</td>
            <td>${renderActiveStatusBadge(user.status)}</td>
            <td>${renderDateTimeUS(user.createdAt)}</td>
            <td>
                <div class="cell-actions">
                    ${user.username !== 'superadmin' ? `
                        <button class="btn btn-outline btn-sm" onclick="editUser('${user.id}')">✎ Sửa</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteUser('${user.id}')">&times; Xóa</button>
                    ` : '<span class="badge badge-secondary">Hệ thống bảo vệ</span>'}
                </div>
            </td>`;
        userTableBody.appendChild(tr);
    });
}

function renderUsersPagination(pageData) {
    renderStandardPagination('userPagination', pageData, (p) => fetchUsers(p), (s) => { currentUserSize = s; fetchUsers(0); }, 'users');
}

async function createUser() {
    const payload = {
        username: document.getElementById('userUsername').value,
        email: document.getElementById('userEmail').value,
        password: document.getElementById('userPassword').value,
        fullName: document.getElementById('userFullName').value,
        phone: document.getElementById('userPhone').value,
        avatarUrl: document.getElementById('userAvatarUrl').value
    };
    try {
        const res = await fetch(USER_API_BASE, { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã tạo người dùng', 'success');
            userModal.classList.remove('show');
            fetchUsers();
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function editUser(id) {
    try {
        const res = await fetch(`${USER_API_BASE}/${id}`, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            editingUserId = id;
            document.getElementById('userUsername').value = data.username;
            document.getElementById('userUsername').readOnly = true;
            document.getElementById('userEmail').value = data.email;
            document.getElementById('userEmail').readOnly = true;
            document.getElementById('userFullName').value = data.fullName || '';
            document.getElementById('userPhone').value = data.phone || '';
            document.getElementById('userAvatarUrl').value = data.avatarUrl || '';
            document.getElementById('passwordGroup').classList.add('hidden');
            document.getElementById('userPassword').required = false;
            document.getElementById('userStatusGroup').classList.remove('hidden');
            document.getElementById('userStatus').value = data.status || 'A';
            document.getElementById('userModalTitle').textContent = 'Chỉnh sửa người dùng';
            userModal.classList.add('show');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function updateUser(id) {
    const payload = {
        fullName: document.getElementById('userFullName').value,
        phone: document.getElementById('userPhone').value,
        avatarUrl: document.getElementById('userAvatarUrl').value,
        status: document.getElementById('userStatus').value
    };
    try {
        const res = await fetch(`${USER_API_BASE}/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã cập nhật người dùng', 'success');
            userModal.classList.remove('show');
            fetchUsers(currentUserPage);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function deleteUser(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa người dùng này không?')) return;
    try {
        const res = await fetch(`${USER_API_BASE}/${id}`, { method: 'DELETE', headers: getHeaders() });
        if (res.ok) { showToast('Đã xóa người dùng', 'success'); fetchUsers(currentUserPage); }
    } catch (err) { showToast('Error', 'error'); }
}

// --- Groups Management ---

async function fetchGroups(page = 0) {
    currentGroupPage = page;
    const code = document.getElementById('filterGroupCode').value;
    const name = document.getElementById('filterGroupName').value;
    const status = document.getElementById('filterGroupStatus').value;

    let url = `${GROUP_API_BASE}?page=${page}&size=${currentGroupSize}&sort=createdAt,desc`;
    if (code) url += `&code=${encodeURIComponent(code)}`;
    if (name) url += `&name=${encodeURIComponent(name)}`;
    if (status) url += `&status=${encodeURIComponent(status)}`;

    try {
        const res = await fetch(url, { headers: getHeaders() });
        if (res.ok) {
            const response = await res.json();
            renderGroupsTable(response.data.content);
            renderGroupsPagination(response.data);
        }
    } catch (err) { showToast('Lỗi tải danh sách nhóm', 'error'); }
}

function renderGroupsTable(groups) {
    groupTableBody.innerHTML = '';
    if (!groups || groups.length === 0) {
        groupTableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Không tìm thấy nhóm quyền</td></tr>';
        return;
    }
    groups.forEach(group => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${group.code}</td>
            <td>${group.name}</td>
            <td>${renderActiveStatusBadge(group.status)}</td>
            <td>${renderDateTimeUS(group.createdAt)}</td>
            <td class="cell-actions">
                ${group.code !== 'SUPER_ADMIN' ? `
                    <button class="btn btn-outline btn-sm" onclick="editGroup('${group.id}')">✎ Sửa</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteGroup('${group.id}')">&times; Xóa</button>
                ` : '<span class="badge badge-secondary">Hệ thống bảo vệ</span>'}
            </td>`;
        groupTableBody.appendChild(tr);
    });
}

function renderGroupsPagination(pageData) {
    renderStandardPagination('groupPagination', pageData, (p) => fetchGroups(p), (s) => { currentGroupSize = s; fetchGroups(0); }, 'groups');
}

async function createGroup() {
    const payload = {
        code: document.getElementById('groupCode').value,
        name: document.getElementById('groupName').value,
        description: document.getElementById('groupDescription').value
    };
    try {
        const res = await fetch(GROUP_API_BASE, { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã tạo nhóm', 'success');
            groupModal.classList.remove('show');
            fetchGroups();
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function editGroup(id) {
    try {
        const res = await fetch(`${GROUP_API_BASE}/${id}`, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            editingGroupId = id;

            // Populate fields
            document.getElementById('groupCode').value = data.code;
            document.getElementById('groupCode').disabled = true;
            document.getElementById('groupName').value = data.name;
            document.getElementById('groupDescription').value = data.description || '';
            document.getElementById('groupStatus').value = data.status;
            document.getElementById('groupStatusGroup').classList.remove('hidden');
            document.getElementById('groupModalTitle').textContent = 'Chỉnh sửa nhóm quyền';

            // Show tabs for editing
            document.getElementById('groupUsersTabBtn').classList.remove('hidden');
            document.getElementById('groupApisTabBtn').classList.remove('hidden');

            renderGroupUsers(data.users || []);
            editingGroupApis = data.permissionTrees || [];
            renderGroupApis(editingGroupApis);

            switchModalTab(groupModal, 'groupGeneralTab');
            groupModal.classList.add('show');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function refreshGroupDetails(id) {
    try {
        const res = await fetch(`${GROUP_API_BASE}/${id}`, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            renderGroupUsers(data.users || []);
            renderGroupApis(data.permissionTrees || []);
        }
    } catch (err) { console.error('Error refreshing group', err); }
}

async function refreshGroupUsers(id) {
    try {
        const res = await fetch(`${GROUP_API_BASE}/${id}`, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            renderGroupUsers(data.users || []);
        }
    } catch (err) { console.error('Error refreshing group users', err); }
}

function renderGroupUsers(users) {
    groupUsersTableBody.innerHTML = '';
    if (users.length === 0) {
        groupUsersTableBody.innerHTML = '<tr><td colspan="3" class="empty-state">No members</td></tr>';
        return;
    }
    users.forEach(user => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${user.username}</td>
            <td>${user.fullName || '-'}</td>
            <td><button type="button" class="btn btn-danger btn-sm" onclick="removeUserFromGroup('${user.id}')">&times;</button></td>
        `;
        groupUsersTableBody.appendChild(tr);
    });
}

function renderGroupApis(apis) {
    groupApisTreeContainer.innerHTML = '';
    if (!apis || apis.length === 0) {
        groupApisTreeContainer.innerHTML = '<div class="empty-state" style="padding: 24px; text-align: center;">No API permissions available</div>';
        return;
    }

    // Group by service -> controller
    const serviceMap = new Map();
    apis.forEach(api => {
        const svc = api.service || 'UNKNOWN_SERVICE';
        const ctrl = api.controller || 'UnknownController';
        if (!serviceMap.has(svc)) serviceMap.set(svc, new Map());
        const ctrlMap = serviceMap.get(svc);
        if (!ctrlMap.has(ctrl)) ctrlMap.set(ctrl, []);
        ctrlMap.get(ctrl).push(api);
    });

    // Render tree
    serviceMap.forEach((ctrlMap, serviceName) => {
        const serviceKey = `svc_${serviceName}`;
        const serviceNode = document.createElement('div');
        serviceNode.className = 'tree-node-service';

        const svcHeader = document.createElement('div');
        svcHeader.className = 'tree-node-service-header' + (treeCollapsedKeys.has(serviceKey) ? ' collapsed' : '');

        // Service Caret
        const caret = document.createElement('span');
        caret.className = 'tree-caret';
        caret.textContent = '▼';
        svcHeader.appendChild(caret);

        // Service Label
        const svcLabel = document.createElement('span');
        svcLabel.textContent = formatServiceName(serviceName);
        svcHeader.appendChild(svcLabel);

        // Service Badge
        const svcBadge = document.createElement('span');
        svcBadge.style.cssText = 'margin-left:auto;margin-right:8px;font-size:0.8em;font-weight:400;color:var(--text-muted)';
        svcHeader.appendChild(svcBadge);

        // Service Checkbox
        const svcCheckbox = document.createElement('input');
        svcCheckbox.type = 'checkbox';
        svcCheckbox.className = 'tree-checkbox service-checkbox';
        svcCheckbox.addEventListener('click', (e) => e.stopPropagation()); // prevent collapsing/expanding
        svcHeader.appendChild(svcCheckbox);

        svcHeader.addEventListener('click', (e) => {
            if (e.target !== svcCheckbox) {
                svcHeader.classList.toggle('collapsed');
                if (treeCollapsedKeys.has(serviceKey)) treeCollapsedKeys.delete(serviceKey);
                else treeCollapsedKeys.add(serviceKey);
            }
        });
        serviceNode.appendChild(svcHeader);

        const svcContent = document.createElement('div');
        svcContent.className = 'tree-node-content';

        const controllerCheckboxes = [];

        ctrlMap.forEach((apiList, controllerName) => {
            const ctrlKey = `ctrl_${serviceName}_${controllerName}`;
            const ctrlNode = document.createElement('div');
            ctrlNode.className = 'tree-node-controller';

            const ctrlHeader = document.createElement('div');
            ctrlHeader.className = 'tree-node-controller-header' + (treeCollapsedKeys.has(ctrlKey) ? ' collapsed' : '');

            // Controller Caret
            const ctrlCaret = document.createElement('span');
            ctrlCaret.className = 'tree-caret';
            ctrlCaret.textContent = '▼';
            ctrlHeader.appendChild(ctrlCaret);

            // Controller Label
            const ctrlLabel = document.createElement('span');
            ctrlLabel.textContent = controllerName;
            ctrlHeader.appendChild(ctrlLabel);

            // Controller Badge
            const ctrlBadge = document.createElement('span');
            ctrlBadge.style.cssText = 'margin-left:auto;margin-right:8px;font-size:0.8em;font-weight:400;color:var(--text-muted)';
            ctrlHeader.appendChild(ctrlBadge);

            // Controller Checkbox
            const ctrlCheckbox = document.createElement('input');
            ctrlCheckbox.type = 'checkbox';
            ctrlCheckbox.className = 'tree-checkbox controller-checkbox';
            ctrlCheckbox.addEventListener('click', (e) => e.stopPropagation()); // prevent collapsing/expanding
            ctrlHeader.appendChild(ctrlCheckbox);

            ctrlHeader.addEventListener('click', (e) => {
                if (e.target !== ctrlCheckbox) {
                    ctrlHeader.classList.toggle('collapsed');
                    if (treeCollapsedKeys.has(ctrlKey)) treeCollapsedKeys.delete(ctrlKey);
                    else treeCollapsedKeys.add(ctrlKey);
                }
            });
            ctrlNode.appendChild(ctrlHeader);

            const ctrlContent = document.createElement('div');
            ctrlContent.className = 'tree-node-content';

            const apiListDiv = document.createElement('div');
            apiListDiv.className = 'tree-node-api-list';

            const apiCheckboxes = [];

            apiList.forEach(api => {
                const apiItem = document.createElement('div');
                apiItem.className = 'tree-node-api-item';

                const leftDiv = document.createElement('div');
                leftDiv.className = 'tree-node-api-left';
                leftDiv.innerHTML = `${renderMethodBadge(api.method)}<span class="tree-node-api-endpoint">${api.endpoint}</span>${api.description ? '<span class="tree-node-api-description">' + api.description + '</span>' : ''}`;

                const rightDiv = document.createElement('div');
                rightDiv.className = 'tree-node-api-right';
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.className = 'tree-checkbox api-checkbox';
                checkbox.checked = !!api.mapped;
                checkbox.title = api.mapped ? 'Granted – click to revoke' : 'Not granted – click to grant';

                checkbox.addEventListener('change', () => {
                    api.mapped = checkbox.checked;
                    checkbox.title = checkbox.checked ? 'Granted – click to revoke' : 'Not granted – click to grant';
                    updateControllerAndServiceState();
                });

                rightDiv.appendChild(checkbox);
                apiItem.appendChild(leftDiv);
                apiItem.appendChild(rightDiv);
                apiListDiv.appendChild(apiItem);

                apiCheckboxes.push({ checkbox, api });
            });

            ctrlContent.appendChild(apiListDiv);
            ctrlNode.appendChild(ctrlContent);
            svcContent.appendChild(ctrlNode);

            // Function to update this controller's checkbox and badge based on child APIs
            function updateControllerState() {
                const total = apiCheckboxes.length;
                const checkedCount = apiCheckboxes.filter(item => item.api.mapped).length;

                if (checkedCount === 0) {
                    ctrlCheckbox.checked = false;
                    ctrlCheckbox.indeterminate = false;
                } else if (checkedCount === total) {
                    ctrlCheckbox.checked = true;
                    ctrlCheckbox.indeterminate = false;
                } else {
                    ctrlCheckbox.checked = false;
                    ctrlCheckbox.indeterminate = true;
                }

                ctrlBadge.textContent = `${checkedCount}/${total}`;
            }

            // Controller checkbox click handler
            ctrlCheckbox.addEventListener('change', () => {
                const isChecked = ctrlCheckbox.checked;
                apiCheckboxes.forEach(item => {
                    item.checkbox.checked = isChecked;
                    item.api.mapped = isChecked;
                    item.checkbox.title = isChecked ? 'Granted – click to revoke' : 'Not granted – click to grant';
                });
                updateControllerState();
                updateServiceState();
            });

            controllerCheckboxes.push({
                ctrlCheckbox,
                updateControllerState,
                apiCheckboxes
            });
        });

        serviceNode.appendChild(svcContent);
        groupApisTreeContainer.appendChild(serviceNode);

        // Function to update service's checkbox and badge based on child controllers
        function updateServiceState() {
            let totalApis = 0;
            let checkedApis = 0;

            controllerCheckboxes.forEach(ctrlItem => {
                totalApis += ctrlItem.apiCheckboxes.length;
                checkedApis += ctrlItem.apiCheckboxes.filter(item => item.api.mapped).length;
            });

            if (checkedApis === 0) {
                svcCheckbox.checked = false;
                svcCheckbox.indeterminate = false;
            } else if (checkedApis === totalApis) {
                svcCheckbox.checked = true;
                svcCheckbox.indeterminate = false;
            } else {
                svcCheckbox.checked = false;
                svcCheckbox.indeterminate = true;
            }

            svcBadge.textContent = `${checkedApis}/${totalApis}`;
        }

        // Service checkbox click handler
        svcCheckbox.addEventListener('change', () => {
            const isChecked = svcCheckbox.checked;
            controllerCheckboxes.forEach(ctrlItem => {
                ctrlItem.ctrlCheckbox.checked = isChecked;
                ctrlItem.ctrlCheckbox.indeterminate = false;
                ctrlItem.apiCheckboxes.forEach(item => {
                    item.checkbox.checked = isChecked;
                    item.api.mapped = isChecked;
                    item.checkbox.title = isChecked ? 'Granted – click to revoke' : 'Not granted – click to grant';
                });
                ctrlItem.updateControllerState();
            });
            updateServiceState();
        });

        // Initialize state for this service and its controllers
        function updateControllerAndServiceState() {
            controllerCheckboxes.forEach(ctrlItem => ctrlItem.updateControllerState());
            updateServiceState();
        }

        updateControllerAndServiceState();
    });
}

function formatServiceName(rawName) {
    if (!rawName) return 'Unknown Service';
    return rawName.replace(/_/g, ' ').replace(/\w\S*/g, txt => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
}

async function populateUserSelect() {
    const select = document.getElementById('selectGroupUser');
    select.innerHTML = '<option value="">Loading...</option>';
    try {
        const res = await fetch(`${USER_API_BASE}?size=100`, { headers: getHeaders() });
        if (res.ok) {
            const response = await res.json();
            const users = response.data.content;
            select.innerHTML = '<option value="">-- Select User --</option>';
            users.forEach(u => {
                const opt = document.createElement('option');
                opt.value = u.id;
                opt.textContent = `${u.username} (${u.fullName || 'No Name'})`;
                select.appendChild(opt);
            });
        }
    } catch (err) { select.innerHTML = '<option value="">Error loading</option>'; }
}

async function populateApiSelect(endpoint = '', method = '') {
    const select = document.getElementById('selectGroupApi');
    select.innerHTML = '<option value="">Loading...</option>';

    let url = `${API_CONN_API_BASE}?size=1000`;
    if (endpoint) url += `&endpoint=${encodeURIComponent(endpoint)}`;
    if (method) url += `&method=${encodeURIComponent(method)}`;

    try {
        const res = await fetch(url, { headers: getHeaders() });
        if (res.ok) {
            const response = await res.json();
            const apis = response.data.content;
            select.innerHTML = '<option value="">-- Select API --</option>';
            apis.forEach(a => {
                const opt = document.createElement('option');
                opt.value = a.id;
                opt.textContent = `${a.method || 'ALL'} ${a.endpoint}`;
                select.appendChild(opt);
            });
        }
    } catch (err) { select.innerHTML = '<option value="">Error loading</option>'; }
}

async function updateGroup(id) {
    const payload = {
        name: document.getElementById('groupName').value,
        description: document.getElementById('groupDescription').value,
        status: document.getElementById('groupStatus').value,
        permissionTrees: editingGroupApis.map(api => ({
            id: api.id,
            isMapped: !!api.mapped
        }))
    };
    try {
        const res = await fetch(`${GROUP_API_BASE}/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã cập nhật nhóm', 'success');
            groupModal.classList.remove('show');
            fetchGroups(currentGroupPage);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function deleteGroup(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa nhóm này không?')) return;
    try {
        const res = await fetch(`${GROUP_API_BASE}/${id}`, { method: 'DELETE', headers: getHeaders() });
        if (res.ok) { showToast('Đã xóa nhóm', 'success'); fetchGroups(currentGroupPage); }
    } catch (err) { showToast('Error', 'error'); }
}

// --- Branches Management ---

async function fetchBranches(page = 0) {
    currentBranchPage = page;
    const code = document.getElementById('filterBranchCode').value;
    const name = document.getElementById('filterBranchName').value;
    const status = document.getElementById('filterBranchStatus').value;

    let url = `${BRANCH_API_BASE}?page=${page}&size=${currentBranchSize}`;
    if (code) url += `&code=${code}`;
    if (name) url += `&name=${name}`;
    if (status) url += `&status=${status}`;

    try {
        const res = await fetch(url, { headers: getHeaders() });
        if (res.ok) {
            const response = await res.json();
            renderBranchesTable(response.data.content);
            renderBranchPagination(response.data);
        }
    } catch (err) { showToast('Lỗi tải danh sách chi nhánh', 'error'); }
}

function renderBranchesTable(branches) {
    branchTableBody.innerHTML = '';
    if (!branches || branches.length === 0) {
        branchTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">Không tìm thấy chi nhánh</td></tr>';
        return;
    }
    branches.forEach(b => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${b.code}</code></td>
            <td>${b.name}</td>
            <td>${renderBranchLevel(b.level)}</td>
            <td>${b.locationName || '-'}</td>
            <td>${renderActiveStatusBadge(b.status)}</td>
            <td class="cell-actions">
                <button class="btn btn-outline btn-sm" onclick="editBranch('${b.id}')">✎ Sửa</button>
                <button class="btn btn-danger btn-sm" onclick="deleteBranch('${b.id}')">&times; Xóa</button>
            </td>`;
        branchTableBody.appendChild(tr);
    });
}

function renderBranchPagination(pageData) {
    renderStandardPagination('branchPagination', pageData, (p) => fetchBranches(p), (s) => { currentBranchSize = s; fetchBranches(0); }, 'branches');
}

async function populateLocationSelect() {
    const select = document.getElementById('selectBranchLocation');
    select.innerHTML = '<option value="">Đang tải...</option>';
    try {
        const res = await fetch(`${LOCATION_API_BASE}?size=100`, { headers: getHeaders() });
        if (res.ok) {
            const response = await res.json();
            const locations = response.data.content;
            select.innerHTML = '<option value="">-- Chọn địa điểm --</option>';
            locations.forEach(l => {
                const opt = document.createElement('option');
                opt.value = l.id;
                opt.textContent = l.nameVn;
                select.appendChild(opt);
            });
        }
    } catch (err) { select.innerHTML = '<option value="">Error loading</option>'; }
}

async function createBranch() {
    const payload = {
        code: document.getElementById('branchCode').value,
        name: document.getElementById('branchName').value,
        level: document.getElementById('branchLevel').value,
        locationId: document.getElementById('selectBranchLocation').value
    };
    try {
        const res = await fetch(BRANCH_API_BASE, { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã tạo chi nhánh', 'success');
            branchModal.classList.remove('show');
            fetchBranches();
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function editBranch(id) {
    try {
        const res = await fetch(`${BRANCH_API_BASE}/${id}`, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            editingBranchId = id;

            await populateLocationSelect();

            document.getElementById('branchCode').value = data.code;
            document.getElementById('branchCode').disabled = true;
            document.getElementById('branchName').value = data.name;
            document.getElementById('branchLevel').value = data.level;
            document.getElementById('selectBranchLocation').value = data.locationId || '';
            document.getElementById('branchStatus').value = data.status;
            document.getElementById('branchStatusGroup').classList.remove('hidden');
            document.getElementById('branchModalTitle').textContent = 'Chỉnh sửa chi nhánh';

            // Show tabs for editing
            document.getElementById('branchShiftsTabBtn').classList.remove('hidden');
            document.getElementById('branchZonesTabBtn').classList.remove('hidden');

            // Reset pagination and fetch
            fetchBranchShifts(id, 0);
            fetchBranchZones(id, 0);

            switchModalTab(branchModal, 'branchGeneralTab');
            branchModal.classList.add('show');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function updateBranch(id) {
    const payload = {
        name: document.getElementById('branchName').value,
        level: document.getElementById('branchLevel').value,
        locationId: document.getElementById('selectBranchLocation').value,
        status: document.getElementById('branchStatus').value
    };
    try {
        const res = await fetch(`${BRANCH_API_BASE}/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã cập nhật chi nhánh', 'success');
            branchModal.classList.remove('show');
            fetchBranches(currentBranchPage);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function deleteBranch(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa chi nhánh này không?')) return;
    try {
        const res = await fetch(`${BRANCH_API_BASE}/${id}`, { method: 'DELETE', headers: getHeaders() });
        if (res.ok) { showToast('Đã xóa chi nhánh', 'success'); fetchBranches(currentBranchPage); }
    } catch (err) { showToast('Error', 'error'); }
}

async function fetchBranchShifts(branchId, page = 0) {
    currentBranchShiftPage = page;
    let url = `${SHIFT_API_BASE}?branchId=${branchId}&page=${page}&size=${currentBranchShiftSize}&sort=code,asc`;
    try {
        const res = await fetch(url, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            renderBranchShifts(data.content);
            renderBranchShiftsPagination(data);
        }
    } catch (err) { console.error('Error fetching branch shifts', err); }
}

function renderBranchShifts(shifts) {
    branchShiftsTableBody.innerHTML = '';
    if (!shifts || shifts.length === 0) {
        branchShiftsTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">Không tìm thấy ca làm việc</td></tr>';
        return;
    }
    shifts.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${s.code}</code></td>
            <td>${s.name}</td>
            <td>${s.startTime.substring(0, 5)} - ${s.endTime.substring(0, 5)}</td>
            <td>${s.breakMinutes || 0}m</td>
            <td>${renderActiveStatusBadge(s.status)}</td>
            <td class="cell-actions">
                <button type="button" class="btn btn-outline btn-sm" onclick="editShift('${s.id}')">✎</button>
                <button type="button" class="btn btn-danger btn-sm" onclick="deleteShift('${s.id}')">&times;</button>
            </td>
        `;
        branchShiftsTableBody.appendChild(tr);
    });
}

function renderBranchShiftsPagination(pageData) {
    renderStandardPagination('branchShiftsPagination', pageData, (p) => fetchBranchShifts(editingBranchId, p), (s) => { currentBranchShiftSize = s; fetchBranchShifts(editingBranchId, 0); }, 'shifts');
}

async function fetchBranchZones(branchId, page = 0) {
    currentBranchZonePage = page;
    let url = `${ZONE_API_BASE}?branchId=${branchId}&page=${page}&size=${currentBranchZoneSize}&sort=code,asc`;
    try {
        const res = await fetch(url, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            renderBranchZones(data.content);
            renderBranchZonesPagination(data);
        }
    } catch (err) { console.error('Error fetching branch zones', err); }
}

function renderBranchZones(zones) {
    branchZonesTableBody.innerHTML = '';
    if (!zones || zones.length === 0) {
        branchZonesTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">Không tìm thấy khu vực</td></tr>';
        return;
    }
    zones.forEach(z => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${z.code}</code></td>
            <td>${z.name}</td>
            <td>${z.parentName || '-'}</td>
            <td>${z.capacity || '-'}</td>
            <td>${renderActiveStatusBadge(z.status)}</td>
            <td class="cell-actions">
                <button type="button" id="editZoneBtn" class="btn btn-outline btn-sm" onclick="editZone('${z.id}')">✎</button>
                <button type="button" id="deleteZoneBtn" class="btn btn-danger btn-sm" onclick="deleteZone('${z.id}')">&times;</button>
            </td>
        `;
        branchZonesTableBody.appendChild(tr);
        // document.getElementById("editZoneBtn").addEventListener('click', (e) => editZone(z.id));
        // document.getElementById("deleteZoneBtn").addEventListener('click', (e) => deleteZone(z.id))
    });
}

function renderBranchZonesPagination(pageData) {
    renderStandardPagination('branchZonesPagination', pageData, (p) => fetchBranchZones(editingBranchId, p), (s) => { currentBranchZoneSize = s; fetchBranchZones(editingBranchId, 0); }, 'zones');
}

// --- Shift CRUD ---
function calculateDurationHours(start, end) {
    const [sH, sM] = start.split(':').map(Number);
    const [eH, eM] = end.split(':').map(Number);
    let diffMinutes = (eH * 60 + eM) - (sH * 60 + sM);
    if (diffMinutes < 0) diffMinutes += 24 * 60;
    return (diffMinutes / 60).toFixed(2);
}

async function createShift() {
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
        branchId: editingBranchId
    };

    try {
        const res = await fetch(SHIFT_API_BASE, { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã tạo ca làm', 'success');
            branchShiftModal.classList.remove('show');
            fetchBranchShifts(editingBranchId, currentBranchShiftPage);
        } else {
            const data = await res.json();
            showToast('Failed: ' + (data.message || data.error?.message || 'Unknown error'), 'error');
        }
    } catch (err) { showToast('Lỗi khi tạo ca làm', 'error'); }
}

async function editShift(id) {
    try {
        const res = await fetch(`${SHIFT_API_BASE}/${id}`, { headers: getHeaders() });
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

            document.getElementById('branchShiftModalTitle').textContent = 'Chỉnh sửa ca làm việc';
            branchShiftModal.classList.add('show');
        }
    } catch (err) { showToast('Lỗi tải chi tiết ca làm', 'error'); }
}

async function updateShift(id) {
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
        branchId: editingBranchId
    };

    try {
        const res = await fetch(`${SHIFT_API_BASE}/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã cập nhật ca làm', 'success');
            branchShiftModal.classList.remove('show');
            fetchBranchShifts(editingBranchId, currentBranchShiftPage);
        } else {
            const data = await res.json();
            showToast('Update failed: ' + (data.message || data.error?.message || 'Unknown error'), 'error');
        }
    } catch (err) { showToast('Lỗi khi cập nhật ca làm', 'error'); }
}

async function deleteShift(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa ca làm này không?')) return;
    try {
        const res = await fetch(`${SHIFT_API_BASE}/${id}`, { method: 'DELETE', headers: getHeaders() });
        if (res.ok) {
            showToast('Đã xóa ca làm', 'success');
            fetchBranchShifts(editingBranchId, currentBranchShiftPage);
        } else {
            showToast('Xóa thất bại', 'error');
        }
    } catch (err) { showToast('Lỗi khi xóa ca làm', 'error'); }
}

// --- Zone CRUD ---
async function populateZoneParentSelect(selectedId = null) {
    const select = document.getElementById('zoneParent');
    select.innerHTML = '<option value="">Không có</option>';

    // Fetch all zones for the current branch to use as parents
    try {
        const res = await fetch(`${ZONE_API_BASE}?branchId=${editingBranchId}&size=100`, { headers: getHeaders() });
        if (res.ok) {
            const response = await res.json();
            const zones = response.data.content;
            zones.forEach(z => {
                // Don't allow a zone to be its own parent
                if (editingZoneId && z.id === editingZoneId) return;

                const opt = document.createElement('option');
                opt.value = z.id;
                opt.textContent = z.name;
                if (selectedId && z.id === selectedId) opt.selected = true;
                select.appendChild(opt);
            });
        }
    } catch (err) { console.error('Error fetching parent zones', err); }
}

async function createZone() {
    const payload = {
        code: document.getElementById('zoneCode').value,
        name: document.getElementById('zoneName').value,
        parentId: document.getElementById('zoneParent').value || null,
        capacity: document.getElementById('zoneCapacity').value ? parseInt(document.getElementById('zoneCapacity').value) : null,
        description: document.getElementById('zoneDescription').value,
        branchId: editingBranchId
    };

    try {
        const res = await fetch(ZONE_API_BASE, { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã tạo khu vực', 'success');
            branchZoneModal.classList.remove('show');
            fetchBranchZones(editingBranchId, currentBranchZonePage);
        } else {
            const data = await res.json();
            showToast('Failed: ' + (data.message || data.error?.message || 'Unknown error'), 'error');
        }
    } catch (err) { showToast('Lỗi khi tạo khu vực', 'error'); }
}

async function editZone(id) {
    try {
        const res = await fetch(`${ZONE_API_BASE}/${id}`, { headers: getHeaders() });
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

            await populateZoneParentSelect(data.parentId);

            document.getElementById('branchZoneModalTitle').textContent = 'Chỉnh sửa khu vực';
            branchZoneModal.classList.add('show');
        }
    } catch (err) { showToast('Lỗi tải chi tiết khu vực', 'error'); }
}

async function updateZone(id) {
    const payload = {
        name: document.getElementById('zoneName').value,
        parentId: document.getElementById('zoneParent').value || null,
        capacity: document.getElementById('zoneCapacity').value ? parseInt(document.getElementById('zoneCapacity').value) : null,
        description: document.getElementById('zoneDescription').value,
        status: document.getElementById('zoneStatus').value,
        branchId: editingBranchId
    };

    try {
        const res = await fetch(`${ZONE_API_BASE}/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Đã cập nhật khu vực', 'success');
            branchZoneModal.classList.remove('show');
            fetchBranchZones(editingBranchId, currentBranchZonePage);
        } else {
            const data = await res.json();
            showToast('Update failed: ' + (data.message || data.error?.message || 'Unknown error'), 'error');
        }
    } catch (err) { showToast('Lỗi khi cập nhật khu vực', 'error'); }
}

async function deleteZone(id) {
    if (!await showConfirmPopup('Bạn có chắc chắn muốn xóa khu vực này không?')) return;
    try {
        const res = await fetch(`${ZONE_API_BASE}/${id}`, { method: 'DELETE', headers: getHeaders() });
        if (res.ok) {
            showToast('Đã xóa khu vực', 'success');
            fetchBranchZones(editingBranchId, currentBranchZonePage);
        } else {
            showToast('Xóa thất bại', 'error');
        }
    } catch (err) { showToast('Lỗi khi xóa khu vực', 'error'); }
}

async function addUserToGroup(groupId, userId) {
    if (!userId) return;
    try {
        const res = await fetch(`${GROUP_API_BASE}/users`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ groupId, userId })
        });
        if (res.ok) {
            showToast('User added to group', 'success');
            addUserToGroupModal.classList.remove('show');
            await refreshGroupUsers(groupId);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed to add user', 'error');
        }
    } catch (err) { showToast('Error adding user', 'error'); }
}

async function removeUserFromGroup(userId) {
    if (!await showConfirmPopup('Are you sure you want to remove this user from the group?')) return;
    try {
        const res = await fetch(`${GROUP_API_BASE}/users`, {
            method: 'DELETE',
            headers: getHeaders(),
            body: JSON.stringify({ groupId: editingGroupId, userId })
        });
        if (res.ok) {
            showToast('User removed', 'info');
            await refreshGroupUsers(editingGroupId);
        }
    } catch (err) { showToast('Error removing user', 'error'); }
}

async function addApiToGroup(groupId, apiConnectionId) {
    if (!apiConnectionId) return;
    try {
        const res = await fetch(`${GROUP_API_BASE}/api-connections`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ groupId, apiConnectionId })
        });
        if (res.ok) {
            showToast('API permission added', 'success');
            if (addApiToGroupModal) addApiToGroupModal.classList.remove('show');
            await refreshGroupDetails(groupId);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed to add API', 'error');
        }
    } catch (err) { showToast('Error adding API', 'error'); }
}

async function removeApiFromGroup(apiConnectionId) {
    if (!await showConfirmPopup('Are you sure you want to remove this API permission?')) return;
    try {
        const res = await fetch(`${GROUP_API_BASE}/api-connections`, {
            method: 'DELETE',
            headers: getHeaders(),
            body: JSON.stringify({ groupId: editingGroupId, apiConnectionId })
        });
        if (res.ok) {
            showToast('API permission removed', 'info');
            await refreshGroupDetails(editingGroupId);
        }
    } catch (err) { showToast('Error removing API', 'error'); }
}

async function toggleApiPermission(checkbox, apiConnectionId) {
    const isGranting = checkbox.checked;
    const groupId = editingGroupId;
    try {
        const res = await fetch(`${GROUP_API_BASE}/api-connections`, {
            method: isGranting ? 'POST' : 'DELETE',
            headers: getHeaders(),
            body: JSON.stringify({ groupId, apiConnectionId })
        });
        if (res.ok) {
            showToast(isGranting ? 'API permission granted' : 'API permission revoked', isGranting ? 'success' : 'info');
            await refreshGroupDetails(groupId);
        } else {
            checkbox.checked = !isGranting; // revert on failure
            const response = await res.json();
            showToast(response.error?.message || 'Failed to update permission', 'error');
        }
    } catch (err) {
        checkbox.checked = !isGranting; // revert on error
        showToast('Error updating permission', 'error');
    }
}

// --- API Connections Management ---

async function fetchApiConnections(page = 0) {
    currentApiPage = page;
    const service = document.getElementById('filterApiService').value;
    const controller = document.getElementById('filterApiController').value;
    const endpoint = document.getElementById('filterApiEndpoint').value;
    const method = document.getElementById('filterApiMethod').value;
    const accessLevel = document.getElementById('filterApiAccess').value;

    let url = `${API_CONN_API_BASE}?page=${page}&size=${currentApiSize}&sort=endpoint,asc`;
    if (service) url += `&service=${encodeURIComponent(service)}`;
    if (controller) url += `&controller=${encodeURIComponent(controller)}`;
    if (endpoint) url += `&endpoint=${encodeURIComponent(endpoint)}`;
    if (method) url += `&method=${encodeURIComponent(method)}`;
    if (accessLevel) url += `&accessLevel=${encodeURIComponent(accessLevel)}`;

    try {
        const res = await fetch(url, { headers: getHeaders() });
        if (res.ok) {
            const response = await res.json();
            renderApiConnectionsTable(response.data.content);
            renderApiPagination(response.data);
        }
    } catch (err) { showToast('Error fetching API connections', 'error'); }
}

function renderApiConnectionsTable(connections) {
    apiTableBody.innerHTML = '';
    if (!connections || connections.length === 0) {
        apiTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">Không tìm thấy kết nối</td></tr>';
        return;
    }
    connections.forEach(conn => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${conn.service || ''}</td>
            <td>${conn.controller || ''}</td>
            <td><code>${conn.endpoint}</code></td>
            <td>${renderMethodBadge(conn.method)}</td>
            <td>${renderAccessLevelBadge(conn.accessLevel)}</td>
            <td class="cell-actions">
                <button class="btn btn-outline btn-sm" onclick="editApiConnection('${conn.id}')">✎ Sửa</button>
                <button class="btn btn-danger btn-sm" onclick="deleteApiConnection('${conn.id}')">&times; Xóa</button>
            </td>`;
        apiTableBody.appendChild(tr);
    });
}

function renderApiPagination(pageData) {
    renderStandardPagination('apiPagination', pageData, (p) => fetchApiConnections(p), (s) => { currentApiSize = s; fetchApiConnections(0); }, 'connections');
}

async function createApiConnection() {
    const payload = {
        service: document.getElementById('apiService').value,
        controller: document.getElementById('apiController').value,
        endpoint: document.getElementById('apiEndpoint').value,
        method: document.getElementById('apiMethod').value,
        accessLevel: document.getElementById('apiAccessLevel').value,
        description: document.getElementById('apiDescription').value
    };
    try {
        const res = await fetch(API_CONN_API_BASE, { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Connection created', 'success');
            apiModal.classList.remove('show');
            fetchApiConnections();
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function editApiConnection(id) {
    try {
        const res = await fetch(`${API_CONN_API_BASE}/${id}`, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            editingApiId = id;
            document.getElementById('apiService').value = data.service || '';
            document.getElementById('apiController').value = data.controller || '';
            document.getElementById('apiEndpoint').value = data.endpoint;
            document.getElementById('apiMethod').value = data.method || 'ALL';
            document.getElementById('apiAccessLevel').value = data.accessLevel;
            document.getElementById('apiDescription').value = data.description || '';

            document.getElementById('apiGroupsTabBtn').classList.remove('hidden');
            renderApiGroupsTable(data.groups || []);

            document.getElementById('apiModalTitle').textContent = 'Chỉnh sửa kết nối API';
            switchModalTab(apiModal, 'apiGeneralTab');
            apiModal.classList.add('show');
        }
    } catch (err) { showToast('Error fetching connection details', 'error'); }
}

function renderApiGroupsTable(groups) {
    const tbody = document.getElementById('apiGroupsTableBody');
    tbody.innerHTML = '';
    if (!groups || groups.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="empty-state">Không có nhóm quyền nào được phép</td></tr>';
        return;
    }
    groups.forEach(g => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${g.code}</code></td>
            <td>${g.name}</td>
            <td>${renderActiveStatusBadge(g.status)}</td>
        `;
        tbody.appendChild(tr);
    });
}

async function updateApiConnection(id) {
    const payload = {
        service: document.getElementById('apiService').value,
        controller: document.getElementById('apiController').value,
        endpoint: document.getElementById('apiEndpoint').value,
        method: document.getElementById('apiMethod').value,
        accessLevel: document.getElementById('apiAccessLevel').value,
        description: document.getElementById('apiDescription').value
    };
    try {
        const res = await fetch(`${API_CONN_API_BASE}/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(payload) });
        if (res.ok) {
            showToast('Connection updated', 'success');
            apiModal.classList.remove('show');
            fetchApiConnections(currentApiPage);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function deleteApiConnection(id) {
    if (!await showConfirmPopup('Are you sure you want to delete this API connection?')) return;
    try {
        const res = await fetch(`${API_CONN_API_BASE}/${id}`, { method: 'DELETE', headers: getHeaders() });
        if (res.ok) { showToast('Connection deleted', 'success'); fetchApiConnections(currentApiPage); }
    } catch (err) { showToast('Error', 'error'); }
}

// --- Utilities ---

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

function renderActiveStatusBadge(status) {
    let statusLabel = status === 'A' ? 'Hoạt động' : 'Ngừng hoạt động';
    let statusClass = status === 'A' ? 'badge-success' : 'badge-secondary';
    return `<span class="badge ${statusClass}">${statusLabel}</span>`;
}

function renderMethodBadge(method) {
    const m = (method || 'ALL').toUpperCase();
    let cls = 'badge-secondary';
    if (m === 'GET') cls = 'badge-method-get';
    else if (m === 'POST') cls = 'badge-method-post';
    else if (m === 'PUT') cls = 'badge-method-put';
    else if (m === 'DELETE') cls = 'badge-method-delete';
    else if (m === 'PATCH') cls = 'badge-method-patch';
    else if (m === 'ALL') cls = 'badge-method-all';

    return `<span class="badge ${cls}">${m}</span>`;
}

function renderAccessLevelBadge(level) {
    let label = level || 'N/A';
    let cls = 'badge-outline';

    if (level === 'P0') {
        label = 'PUBLIC';
        cls = 'badge-access-p0';
    } else if (level === 'P1') {
        label = 'AUTH WITHOUT ROLE';
        cls = 'badge-access-p1';
    } else if (level === 'P2') {
        label = 'AUTH WITH ROLE';
        cls = 'badge-access-p2';
    }

    return `<span class="badge ${cls}">${label}</span>`;
}

function renderBranchLevel(levelId) {
    const levels = {
        'HQT': 'Trụ sở chính',
        'REG': 'Khu vực',
        'BRA': 'Chi nhánh',
        'DEP': 'Phòng ban'
    };
    const label = levels[levelId] || levelId || 'N/A';
    return `<span class="badge badge-outline">${label}</span>`;
}

function renderDateTimeUS(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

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


async function fetchLocations(page = 0) {
    currentLocationPage = page;
    const nameVn = document.getElementById('locationSearchName')?.value || '';
    const level = document.getElementById('locationSearchLevel')?.value || '';

    let url = `${LOCATION_API_BASE}?page=${page}&size=${currentLocationSize}&sort=createdAt,desc`;
    if (nameVn) url += `&nameVn=${encodeURIComponent(nameVn)}`;
    if (level) url += `&level=${encodeURIComponent(level)}`;

    try {
        const res = await fetch(url, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            renderLocationsTable(data.content);
            renderLocationPagination(data);
        } else {
            renderLocationsTable([]);
        }
    } catch (err) { console.error('Error fetching locations', err); }
}

function renderLocationsTable(locations) {
    locationTableBody.innerHTML = '';
    if (!locations || locations.length === 0) {
        locationTableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Không tìm thấy địa điểm</td></tr>';
        return;
    }
    locations.forEach(loc => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${loc.nameVn}</td>
            <td>${loc.nameEn}</td>
            <td>${renderLocationLevel(loc.level)}</td>
            <td>${renderDateTimeUS(loc.createdAt)}</td>
            <td class="cell-actions">
                <button class="btn btn-outline btn-sm" onclick="editLocation('${loc.id}')">✎ Sửa</button>
                <button class="btn btn-danger btn-sm" onclick="deleteLocation('${loc.id}')">&times; Xóa</button>
            </td>`;
        locationTableBody.appendChild(tr);
    });
}

function renderLocationPagination(pageData) {
    renderStandardPagination('locationPagination', pageData, (p) => fetchLocations(p), (s) => { currentLocationSize = s; fetchLocations(0); }, 'locations');
}

function renderLocationLevel(levelId) {
    const levels = {
        'CTR': 'Quốc gia',
        'PRO': 'Tỉnh',
        'CTY': 'Thành phố',
        'DIS': 'Quận/Huyện',
        'WAR': 'Phường/Xã',
        'STR': 'Đường',
        'HOU': 'Địa chỉ'
    };
    return `<span class="badge badge-outline">${levels[levelId] || levelId}</span>`;
}

async function populateLocationParentSelect(selectedId = null) {
    const select = document.getElementById('locationParentId');
    select.innerHTML = '<option value="">Không có</option>';
    try {
        // Fetch a list of potential parents (e.g., higher level locations)
        // For simplicity, we fetch the first page of all locations
        const res = await fetch(`${LOCATION_API_BASE}?size=100`, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            data.content.forEach(loc => {
                if (editingLocationId && loc.id === editingLocationId) return;
                const opt = document.createElement('option');
                opt.value = loc.id;
                opt.textContent = `${loc.nameVn} (${loc.level})`;
                if (selectedId && loc.id === selectedId) opt.selected = true;
                select.appendChild(opt);
            });
        }
    } catch (err) { console.error('Error populating parents', err); }
}

async function createLocation() {
    const payload = {
        nameVn: document.getElementById('locationNameVn').value,
        nameEn: document.getElementById('locationNameEn').value,
        nameNormalized: document.getElementById('locationNameNormalized').value,
        level: document.getElementById('locationLevel').value,
        parentId: document.getElementById('locationParentId').value || null
    };

    try {
        const res = await fetch(LOCATION_API_BASE, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(payload)
        });
        if (res.ok) {
            showToast('Location created', 'success');
            locationModal.classList.remove('show');
            fetchLocations(0);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed to create', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function editLocation(id) {
    try {
        const res = await fetch(`${LOCATION_API_BASE}/${id}`, { headers: getHeaders() });
        if (res.ok) {
            const { data } = await res.json();
            editingLocationId = id;
            document.getElementById('locationNameVn').value = data.nameVn;
            document.getElementById('locationNameEn').value = data.nameEn;
            document.getElementById('locationNameNormalized').value = data.nameNormalized;
            document.getElementById('locationLevel').value = data.level;

            await populateLocationParentSelect(data.parentId);

            document.getElementById('locationModalTitle').textContent = 'Chỉnh sửa địa điểm';
            locationModal.classList.add('show');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function updateLocation(id) {
    const payload = {
        nameVn: document.getElementById('locationNameVn').value,
        nameEn: document.getElementById('locationNameEn').value,
        nameNormalized: document.getElementById('locationNameNormalized').value,
        level: document.getElementById('locationLevel').value,
        parentId: document.getElementById('locationParentId').value || null
    };

    try {
        const res = await fetch(`${LOCATION_API_BASE}/${id}`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(payload)
        });
        if (res.ok) {
            showToast('Location updated', 'success');
            locationModal.classList.remove('show');
            fetchLocations(currentLocationPage);
        } else {
            const response = await res.json();
            showToast(response.error?.message || 'Failed to update', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

async function deleteLocation(id) {
    if (!await showConfirmPopup('Are you sure you want to delete this location?')) return;
    try {
        const res = await fetch(`${LOCATION_API_BASE}/${id}`, { method: 'DELETE', headers: getHeaders() });
        if (res.ok) {
            showToast('Location deleted', 'success');
            fetchLocations(currentLocationPage);
        } else {
            showToast('Xóa thất bại', 'error');
        }
    } catch (err) { showToast('Error', 'error'); }
}

/**
 * Hiển thị popup xác nhận đẹp thay thế cho window.confirm
 */
function showConfirmPopup(message, options = {}) {
    return new Promise((resolve) => {
        const title = options.title || 'Confirm Action';
        const confirmText = options.confirmText || 'Confirm';
        const cancelText = options.cancelText || 'Cancel';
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
