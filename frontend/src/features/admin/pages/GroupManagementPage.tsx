import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Users, Key } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import type { GroupApiPermission, GroupResponse } from '@/types/auth.types';

export const GroupManagementPage = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states
  const [inputCode, setInputCode] = useState('');
  const [inputName, setInputName] = useState('');
  const [inputStatus, setInputStatus] = useState('');

  // Actual search query states
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const handleSearch = () => {
    setFilterCode(inputCode);
    setFilterName(inputName);
    setFilterStatus(inputStatus);
    setPage(0);
  };

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupResponse | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'general' | 'users' | 'apis'>('general');

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'A' | 'D' | null>('A');

  // Assign user modal state
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>('');

  // Tree collapsed keys state
  const [collapsedKeys, setCollapsedKeys] = useState<Record<string, boolean>>({});

  // Local state for API permissions tree (batch saved)
  const [localPermissionTrees, setLocalPermissionTrees] = useState<GroupApiPermission[]>([]);

  const toggleCollapse = (key: string) => {
    setCollapsedKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Fetch groups list
  const { data: groupsRes, isLoading } = useQuery({
    queryKey: ['groupsList', page, size, filterCode, filterName, filterStatus],
    queryFn: () =>
      api.auth.getAllGroups(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
  });
  const groupsResData = groupsRes?.data?.data;
  const groups = groupsResData?.content || [];
  const pageData = {
    totalPages: groupsResData?.totalPages || 1,
    totalElements: groupsResData?.totalElements || 0,
  };

  // Fetch group details (contains member users & API permissions tree)
  const { data: groupDetailsRes, refetch: refetchDetails } = useQuery({
    queryKey: ['groupDetails', editingGroup?.id],
    queryFn: () => api.auth.getGroupById(editingGroup?.id || ''),
    enabled: !!editingGroup?.id,
  });
  const groupDetails = groupDetailsRes?.data?.data || null;

  useEffect(() => {
    function updatePermissionTrees() {
      const filterPermissionTrees = groupDetails?.permissionTrees
        ? groupDetails.permissionTrees.filter((api) => api.accessLevel === 'P2')
        : [];

      setLocalPermissionTrees(filterPermissionTrees);
    }
    updatePermissionTrees();
  }, [groupDetails]);

  const groupMembers = groupDetails?.users || [];
  // const groupPermissionTree = groupDetails?.permissionTrees || [];

  // Fetch users & api connections for dropdowns and permissions mapping
  const { data: allUsersRes } = useQuery({
    queryKey: ['usersAllForGroup'],
    queryFn: () => api.auth.getAllUsers({}, { page: 0, size: 1000 }),
    enabled: isModalOpen,
  });
  const usersResData = allUsersRes?.data?.data;
  const allUsers = usersResData?.content || [];

  // const { data: allApisRes } = useQuery({
  //   queryKey: ['apisAllForGroup'],
  //   queryFn: () => api.auth.getAllApiConnectionsWithFilter({}, { page: 0, size: 1000 }),
  //   enabled: isModalOpen,
  // });
  // const apisResData = allApisRes?.data?.data;
  const permissionTrees = localPermissionTrees;

  // Mutations
  const createMutation = useMutation({
    mutationFn: api.auth.createGroup,
    onSuccess: () => {
      toast.success('Tạo nhóm quyền thành công!');
      queryClient.invalidateQueries({ queryKey: ['groupsList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể tạo nhóm';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.auth.updateGroup(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật nhóm quyền thành công!');
      queryClient.invalidateQueries({ queryKey: ['groupsList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.auth.deleteGroup,
    onSuccess: () => {
      toast.success('Xóa nhóm quyền thành công!');
      queryClient.invalidateQueries({ queryKey: ['groupsList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const addUserMutation = useMutation({
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) =>
      api.auth.assignUsersToGroup(groupId, [userId]),
    onSuccess: () => {
      toast.success('Thêm thành viên vào nhóm thành công!');
      refetchDetails();
      setIsAddUserOpen(false);
      setSelectedUserId('');
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể thêm';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const removeUserMutation = useMutation({
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) =>
      api.auth.removeUsersFromGroup(groupId, [userId]),
    onSuccess: () => {
      toast.success('Đã gỡ thành viên khỏi nhóm');
      refetchDetails();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể gỡ';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingGroup(null);
    setCode('');
    setName('');
    setDescription('');
    setStatus('A');
    setActiveModalTab('general');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (group: any) => {
    setEditingGroup(group);
    setCode(group.code || '');
    setName(group.name || '');
    setDescription(group.description || '');
    setStatus(group.status || 'A');
    setActiveModalTab('general');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingGroup(null);
    setLocalPermissionTrees([]);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!code || !name) {
      toast.error('Vui lòng nhập mã và tên nhóm');
      return;
    }

    const payload: any = {
      code,
      name,
      description,
      status,
    };

    if (editingGroup) {
      payload.permissionTrees = localPermissionTrees.map((api) => ({
        id: api.id,
        isMapped: !!api.mapped,
        mapped: !!api.mapped,
      }));
      updateMutation.mutate({ id: editingGroup.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = async (id: string, gcode: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa nhóm quyền "${gcode}"?`, {
      title: 'Xóa nhóm quyền',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  const handleAddUser = () => {
    if (!selectedUserId || !editingGroup) return;
    addUserMutation.mutate({
      groupId: editingGroup.id,
      userId: selectedUserId,
    });
  };

  const handleRemoveUser = async (userId: string) => {
    if (!editingGroup) return;
    const confirm = await showConfirm('Bạn có chắc chắn muốn gỡ người dùng này khỏi nhóm?', {
      title: 'Gỡ người dùng',
      confirmText: 'Xác nhận gỡ',
      cancelText: 'Quay lại',
      type: 'warning',
    });
    if (confirm) {
      removeUserMutation.mutate({ groupId: editingGroup.id, userId });
    }
  };

  const handleTogglePermission = (apiIds: string[], isCurrentlyMapped: boolean) => {
    if (!editingGroup || apiIds.length === 0) return;
    setLocalPermissionTrees((prev) =>
      prev.map((item) => {
        if (apiIds.includes(item.id)) {
          return {
            ...item,
            mapped: !isCurrentlyMapped,
          };
        }
        return item;
      })
    );
  };

  // Group allApis by service -> controller
  const groupedApis: Record<string, Record<string, GroupApiPermission[]>> = (() => {
    const serviceMap: Record<string, Record<string, any[]>> = {};
    permissionTrees.forEach((apiItem) => {
      const svc = apiItem.service || 'UNKNOWN_SERVICE';
      const ctrl = apiItem.controller || 'UnknownController';
      if (!serviceMap[svc]) {
        serviceMap[svc] = {};
      }
      if (!serviceMap[svc][ctrl]) {
        serviceMap[svc][ctrl] = [];
      }
      serviceMap[svc][ctrl].push(apiItem);
    });
    return serviceMap;
  })();

  const formatServiceName = (rawName: string) => {
    if (!rawName) return 'Unknown Service';
    return rawName
      .replace(/_/g, ' ')
      .replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase());
  };

  return (
    <div className="tab-pane active">
      {/* Top action bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
          Quản lý Nhóm quyền (Roles)
        </h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo nhóm quyền mới</span>
        </button>
      </div>

      {/* Filter panel */}
      <div className="glass-panel search-panel mb-3" style={{ padding: '1.25rem' }}>
        <div
          className="search-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
          }}
        >
          <div className="form-group mb-0">
            <label htmlFor="filterGroupCode">Mã nhóm</label>
            <input
              id="filterGroupCode"
              type="text"
              className="form-control"
              placeholder="Tìm theo mã nhóm..."
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterGroupName">Tên nhóm</label>
            <input
              id="filterGroupName"
              type="text"
              className="form-control"
              placeholder="Tìm theo tên nhóm..."
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterGroupStatus">Trạng thái</label>
            <select
              id="filterGroupStatus"
              className="form-control"
              value={inputStatus}
              onChange={(e) => setInputStatus(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="A">Hoạt động</option>
              <option value="D">Ngừng hoạt động</option>
            </select>
          </div>
          <div className="form-group mb-0 flex-end">
            <button type="button" className="btn btn-primary" onClick={handleSearch}>
              Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* Groups table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Mã nhóm (Code)</th>
                <th>Tên nhóm quyền</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách nhóm quyền...
                  </td>
                </tr>
              ) : groups.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không tìm thấy nhóm quyền nào.
                  </td>
                </tr>
              ) : (
                groups.map((group, index: number) => {
                  const isActive = group.status === 'A';
                  const isProtected = group.code === 'SUPER_ADMIN' || group.code === 'GR_ADMIN';
                  return (
                    <tr key={group.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <code>{group.code}</code>
                      </td>
                      <td>
                        <strong>{group.name}</strong>
                      </td>
                      <td>
                        <span className={`badge ${isActive ? 'badge-success' : 'badge-secondary'}`}>
                          {isActive ? 'Hoạt động' : 'Ngừng hoạt động'}
                        </span>
                      </td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenEdit(group)}
                            className="btn btn-outline btn-sm"
                            title="Sửa & cấu hình phân quyền"
                          >
                            <Edit2 size={12} /> Sửa
                          </button>
                          {!isProtected && (
                            <button
                              onClick={() => group.id && handleDelete(group.id, group.code || '')}
                              className="btn btn-danger btn-sm"
                              title="Xóa nhóm quyền"
                            >
                              <Trash2 size={12} /> Xóa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pageData.totalElements > 0 && (
          <Pagination
            page={page}
            size={size}
            setPage={setPage}
            setSize={setSize}
            totalPages={pageData.totalPages}
            totalElements={pageData.totalElements}
          />
        )}
      </div>

      {/* Main configuration Modal */}
      {isModalOpen && (
        <div className="modal-overlay show" onClick={handleCloseModal}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingGroup ? `Cấu hình nhóm: ${code}` : 'Tạo nhóm quyền mới'}</h2>
              <button className="close-modal" onClick={handleCloseModal}>
                &times;
              </button>
            </div>

            {/* Modal Tabs Header */}
            {editingGroup && (
              <div className="modal-tabs">
                <div
                  className={`modal-tab${activeModalTab === 'general' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('general')}
                >
                  Thông tin chung
                </div>
                <div
                  className={`modal-tab${activeModalTab === 'users' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('users')}
                >
                  <Users size={14} style={{ marginRight: '4px' }} /> Thành viên (
                  {groupMembers.length})
                </div>
                <div
                  className={`modal-tab${activeModalTab === 'apis' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('apis')}
                >
                  <Key size={14} style={{ marginRight: '4px' }} /> Quyền API
                </div>
              </div>
            )}

            {activeModalTab === 'general' && (
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Mã nhóm quyền (Group Code)</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingGroup}
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="E.g., MANAGER_BRANCH_A..."
                  />
                </div>

                <div className="form-group">
                  <label>Tên nhóm hiển thị</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="E.g., Quản lý Chi nhánh A..."
                  />
                </div>

                <div className="form-group">
                  <label>Mô tả chi tiết</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Mô tả chức năng hoặc phạm vi quyền của nhóm..."
                  />
                </div>

                <div className="form-group">
                  <label>Trạng thái hoạt động</label>
                  <select
                    className="form-control"
                    value={status || ''}
                    onChange={(e) => setStatus(e.target.value as any)}
                  >
                    <option value="">-- Chọn trạng thái --</option>
                    <option value="A">Hoạt động</option>
                    <option value="D">Ngừng hoạt động</option>
                  </select>
                </div>

                {/* <div className="modal-footer mt-4 pt-3 border-top">
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="btn btn-primary w-100"
                  >
                    Lưu nhóm quyền
                  </button>
                </div> */}
              </form>
            )}

            {activeModalTab === 'users' && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-semibold">Danh sách thành viên thuộc nhóm</span>
                  <button
                    type="button"
                    onClick={() => setIsAddUserOpen(true)}
                    className="btn btn-primary btn-sm"
                  >
                    + Thêm thành viên
                  </button>
                </div>

                {isAddUserOpen && (
                  <div
                    className="p-3 mb-3 rounded border"
                    style={{
                      background: 'rgba(255,255,255,0.02)',
                      borderColor: 'var(--surface-border)',
                    }}
                  >
                    <label className="d-block mb-2 text-sm">Chọn tài khoản muốn gán:</label>
                    <div className="d-flex gap-2">
                      <select
                        className="form-control"
                        value={selectedUserId}
                        onChange={(e) => setSelectedUserId(e.target.value)}
                      >
                        <option value="">-- Chọn người dùng --</option>
                        {allUsers
                          .filter((u: any) => !groupMembers.some((m: any) => m.id === u.id))
                          .map((u: any) => (
                            <option key={u.id} value={u.id}>
                              {u.username} ({u.email})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddUser}
                        disabled={!selectedUserId || addUserMutation.isPending}
                        className="btn btn-success"
                      >
                        Gán
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAddUserOpen(false)}
                        className="btn btn-secondary"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}

                <div className="table-container" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Tên tài khoản</th>
                        <th>Họ tên</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupMembers.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="text-center text-muted py-3">
                            Chưa có người dùng nào thuộc nhóm này.
                          </td>
                        </tr>
                      ) : (
                        groupMembers.map((member: any) => (
                          <tr key={member.id}>
                            <td>
                              <strong>{member.username}</strong>
                            </td>
                            <td>{member.fullName || '-'}</td>
                            <td>
                              <button
                                type="button"
                                onClick={() => handleRemoveUser(member.id)}
                                className="btn btn-danger btn-sm"
                                disabled={removeUserMutation.isPending}
                              >
                                &times; Gỡ
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeModalTab === 'apis' && (
              <div>
                <span className="fw-semibold d-block mb-3">Phân quyền Endpoint API (RBAC)</span>
                <p className="text-muted text-sm mb-3">
                  Tích chọn các Endpoint API bên dưới để cấp quyền truy cập. Hệ thống sẽ tự động
                  đồng bộ.
                </p>

                <div
                  className="tree-container"
                  style={{
                    maxHeight: '350px',
                    overflowY: 'auto',
                  }}
                >
                  {permissionTrees.length === 0 ? (
                    <div className="empty-state text-center text-muted py-4">
                      No API permissions available
                    </div>
                  ) : (
                    Object.entries(groupedApis).map(([serviceName, controllers]) => {
                      const serviceKey = `svc_${serviceName}`;
                      const isServiceCollapsed = !!collapsedKeys[serviceKey];

                      const allApisUnderService: any[] = [];
                      Object.values(controllers).forEach((apiList) => {
                        allApisUnderService.push(...apiList);
                      });
                      const checkedApisUnderService = allApisUnderService.filter((apiItem) =>
                        permissionTrees.some((t: any) => t.id === apiItem.id && t.mapped)
                      );
                      const isServiceChecked =
                        allApisUnderService.length > 0 &&
                        checkedApisUnderService.length === allApisUnderService.length;
                      const isServiceIndeterminate =
                        checkedApisUnderService.length > 0 &&
                        checkedApisUnderService.length < allApisUnderService.length;
                      const serviceApiIds = allApisUnderService.map((apiItem) => apiItem.id);

                      return (
                        <div key={serviceName} className="tree-node-service">
                          <div
                            className={`tree-node-service-header ${isServiceCollapsed ? 'collapsed' : ''}`}
                            onClick={(e) => {
                              if ((e.target as HTMLElement).tagName !== 'INPUT') {
                                toggleCollapse(serviceKey);
                              }
                            }}
                          >
                            <span className="tree-caret">▼</span>
                            <span>{formatServiceName(serviceName)}</span>
                            <span
                              style={{
                                marginLeft: 'auto',
                                marginRight: '8px',
                                fontSize: '0.8em',
                                fontWeight: 400,
                                color: 'var(--text-muted)',
                              }}
                            >
                              {checkedApisUnderService.length}/{allApisUnderService.length}
                            </span>
                            <input
                              type="checkbox"
                              className="tree-checkbox service-checkbox"
                              ref={(el) => {
                                if (el) el.indeterminate = isServiceIndeterminate;
                              }}
                              checked={isServiceChecked}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() =>
                                handleTogglePermission(serviceApiIds, isServiceChecked)
                              }
                            />
                          </div>

                          <div className="tree-node-content">
                            {Object.entries(controllers).map(([controllerName, apiList]) => {
                              const ctrlKey = `ctrl_${serviceName}_${controllerName}`;
                              const isCtrlCollapsed = !!collapsedKeys[ctrlKey];

                              const checkedApisUnderCtrl = apiList.filter((apiItem) =>
                                permissionTrees.some((t) => t.id === apiItem.id && t.mapped)
                              );
                              const isCtrlChecked =
                                apiList.length > 0 &&
                                checkedApisUnderCtrl.length === apiList.length;
                              const isCtrlIndeterminate =
                                checkedApisUnderCtrl.length > 0 &&
                                checkedApisUnderCtrl.length < apiList.length;
                              const ctrlApiIds = apiList.map((apiItem) => apiItem.id);

                              return (
                                <div key={controllerName} className="tree-node-controller">
                                  <div
                                    className={`tree-node-controller-header ${isCtrlCollapsed ? 'collapsed' : ''}`}
                                    onClick={(e) => {
                                      if ((e.target as HTMLElement).tagName !== 'INPUT') {
                                        toggleCollapse(ctrlKey);
                                      }
                                    }}
                                  >
                                    <span className="tree-caret">▼</span>
                                    <span>{controllerName}</span>
                                    <span
                                      style={{
                                        marginLeft: 'auto',
                                        marginRight: '8px',
                                        fontSize: '0.8em',
                                        fontWeight: 400,
                                        color: 'var(--text-muted)',
                                      }}
                                    >
                                      {checkedApisUnderCtrl.length}/{apiList.length}
                                    </span>
                                    <input
                                      type="checkbox"
                                      className="tree-checkbox controller-checkbox"
                                      ref={(el) => {
                                        if (el) el.indeterminate = isCtrlIndeterminate;
                                      }}
                                      checked={isCtrlChecked}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={() =>
                                        handleTogglePermission(ctrlApiIds, isCtrlChecked)
                                      }
                                    />
                                  </div>

                                  <div className="tree-node-content">
                                    <div className="tree-node-api-list">
                                      {apiList.map((apiItem) => {
                                        const isMapped = permissionTrees.some(
                                          (t) => t.id === apiItem.id && t.mapped
                                        );

                                        return (
                                          <div key={apiItem.id} className="tree-node-api-item">
                                            <div className="tree-node-api-left">
                                              <span
                                                className={`badge ${
                                                  apiItem.method === 'GET'
                                                    ? 'badge-success'
                                                    : apiItem.method === 'POST'
                                                      ? 'badge-primary'
                                                      : apiItem.method === 'PUT'
                                                        ? 'badge-warning'
                                                        : 'badge-danger'
                                                }`}
                                                style={{ minWidth: '55px', textAlign: 'center' }}
                                              >
                                                {apiItem.method || 'ALL'}
                                              </span>
                                              <span className="tree-node-api-endpoint">
                                                {apiItem.endpoint}
                                              </span>
                                              {apiItem.description && (
                                                <span className="tree-node-api-description">
                                                  {apiItem.description}
                                                </span>
                                              )}
                                            </div>
                                            <div className="tree-node-api-right">
                                              <input
                                                type="checkbox"
                                                className="tree-checkbox api-checkbox"
                                                checked={isMapped}
                                                onChange={() =>
                                                  handleTogglePermission([apiItem.id], isMapped)
                                                }
                                                title={
                                                  isMapped
                                                    ? 'Granted - click to revoke'
                                                    : 'Not granted - click to grant'
                                                }
                                              />
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            <div className="modal-footer mt-4 pt-3 border-top">
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={createMutation.isPending || updateMutation.isPending}
                className="btn btn-primary w-100"
              >
                Lưu nhóm quyền
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupManagementPage;
