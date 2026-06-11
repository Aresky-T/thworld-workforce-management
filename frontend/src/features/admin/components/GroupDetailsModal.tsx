import React, { useEffect, useState } from 'react';
import { Key, Users, Check, X, SaveIcon } from 'lucide-react';
import type { GroupApiPermission, GroupResponse } from '@/types/auth.types.ts';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import showConfirm from '@/components/common/ConfirmModal.tsx';
import type { ActiveStatus } from '@/types/enumerate.types.ts';

const GroupDetailsModal: React.FC<{
  open: boolean;
  group: GroupResponse | null;
  saveButtonDisabled: boolean;
  onClose: () => void;
  onSubmit: (formData: {
    code: string;
    name: string;
    description: string;
    status: ActiveStatus;
    permissionTrees: GroupApiPermission[];
  }) => void;
}> = ({ open, group, saveButtonDisabled, onClose, onSubmit }) => {
  // Modals state
  const [activeModalTab, setActiveModalTab] = useState<'general' | 'users' | 'apis'>('general');

  // Form states
  const [code, setCode] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [status, setStatus] = useState<ActiveStatus>('A');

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

  // Fetch group details (contains member users & API permissions tree)
  const { data: groupDetailsRes, refetch: refetchDetails } = useQuery({
    queryKey: ['groupDetails', group?.id],
    queryFn: () => api.auth.getGroupById(group?.id || ''),
    enabled: !!group?.id,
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
    enabled: open,
  });
  const usersResData = allUsersRes?.data?.data;
  const allUsers = usersResData?.content || [];

  const addUserMutation = useMutation({
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) =>
      api.auth.assignUserToGroup(groupId, userId),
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
      api.auth.removeUserFromGroup(groupId, userId),
    onSuccess: () => {
      toast.success('Đã gỡ thành viên khỏi nhóm');
      refetchDetails();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể gỡ';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const handleAddUser = () => {
    if (!selectedUserId || !group) return;
    addUserMutation.mutate({
      groupId: group.id,
      userId: selectedUserId,
    });
  };

  const handleRemoveUser = async (userId: string) => {
    if (!group) return;
    const confirm = await showConfirm('Bạn có chắc chắn muốn gỡ người dùng này khỏi nhóm?', {
      title: 'Gỡ người dùng',
      confirmText: 'Xác nhận gỡ',
      cancelText: 'Quay lại',
      type: 'warning',
    });
    if (confirm) {
      removeUserMutation.mutate({ groupId: group.id, userId });
    }
  };

  const handleTogglePermission = (apiIds: string[], isCurrentlyMapped: boolean) => {
    if (!group || apiIds.length === 0) return;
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
  const permissionTrees = localPermissionTrees;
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

  function handleSubmit() {
    onSubmit({
      code,
      name,
      description,
      status,
      permissionTrees,
    });
  }

  useEffect(() => {
    (function () {
      setCode(open ? groupDetails?.code || '' : '');
      setName(open ? groupDetails?.name || '' : '');
      setDescription(open ? groupDetails?.description || '' : '');
      setStatus(open ? groupDetails?.status || 'A' : 'A');

      if (open && !groupDetails) {
        setActiveModalTab('general');
      }

      if (!open) {
        setLocalPermissionTrees([]);
      }
    })();
  }, [open, groupDetails]);

  return (
    <div className={`modal-overlay${open ? ' show' : ''}`}>
      <div
        className="modal-container"
        style={{
          maxWidth: activeModalTab === 'general' ? '900px' : '1200px',
          width: '100%',
          // transition: 'max-width 0.3s ease-in-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>{group ? `Chi tiết nhóm: ${code} (${name})` : 'Tạo nhóm quyền mới'}</h2>
          <button className="close-modal" onClick={onClose}>
            &times;
          </button>
        </div>

        {/* Modal Tabs Header */}
        {group && (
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
              <Users size={14} style={{ marginRight: '4px' }} /> Thành viên ({groupMembers.length})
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
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
          >
            <div className="form-group">
              <label>Mã nhóm quyền (Group Code)</label>
              <input
                type="text"
                required
                disabled={!!group}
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
          </form>
        )}

        {activeModalTab === 'users' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-semibold">Danh sách thành viên thuộc nhóm</span>
              {!isAddUserOpen && (
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(true)}
                  className="btn btn-primary btn-sm"
                >
                  + Thêm thành viên
                </button>
              )}
            </div>

            {isAddUserOpen && (
              <div
                className="p-3 mb-3 rounded border"
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  borderColor: 'var(--surface-border)',
                }}
              >
                <label className="d-block mb-2 text-sm">Chọn tài khoản muốn thêm vào nhóm:</label>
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
                    <Check size={18} /> Lưu
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddUserOpen(false)}
                    className="btn btn-secondary"
                  >
                    <X size={18} /> Hủy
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
              Tích chọn các Endpoint API bên dưới để cấp quyền truy cập. Sau đó Lưu để hệ thống sẽ
              tự động đồng bộ.
            </p>

            <div
              className="tree-container"
              style={{
                maxHeight: '650px',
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
                  const isServiceCollapsed = collapsedKeys[serviceKey];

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
                          onChange={() => handleTogglePermission(serviceApiIds, isServiceChecked)}
                        />
                      </div>

                      <div className="tree-node-content">
                        {Object.entries(controllers).map(([controllerName, apiList]) => {
                          const ctrlKey = `ctrl_${serviceName}_${controllerName}`;
                          const isCtrlCollapsed = collapsedKeys[ctrlKey];

                          const checkedApisUnderCtrl = apiList.filter((apiItem) =>
                            permissionTrees.some((t) => t.id === apiItem.id && t.mapped)
                          );
                          const isCtrlChecked =
                            apiList.length > 0 && checkedApisUnderCtrl.length === apiList.length;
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
                                  onChange={() => handleTogglePermission(ctrlApiIds, isCtrlChecked)}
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
            onClick={handleSubmit}
            disabled={saveButtonDisabled}
            className="btn btn-primary"
          >
            <SaveIcon size={18}/>
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
};

export default GroupDetailsModal;
