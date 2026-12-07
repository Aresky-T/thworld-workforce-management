import type { GroupResponse } from '@/types/auth.types';
import type {
  NotificationPermissionRequest,
  PermissionType,
} from '@/types/notification-template.types';
import React, { useEffect, useMemo, useState } from 'react';
// import { useTranslation } from 'react-i18next';

type PermissionTreeNode = {
  id: string;
  type: PermissionType;
  title?: string;
  groups: {
    code: string;
    checked: boolean;
  }[];
};

const ALLOWED_PERMISSION_TYPES: PermissionType[] = ['SENDER', 'RECEIVER'];

const NotificationTemplateDetailsPermissionTab: React.FC<{
  permissions: NotificationPermissionRequest[];
  groups: GroupResponse[];
  onPermissionChange?: (permissions: NotificationPermissionRequest[]) => void;
}> = ({ permissions, groups, onPermissionChange }) => {
  // const { t, i18n } = useTranslation();

  const [permissionTrees, setPermissionTrees] = useState<PermissionTreeNode[]>([
    {
      id: 'sender',
      type: 'SENDER',
      title: 'Quyền gửi thông báo',
      groups: [],
    },
    {
      id: 'receiver',
      type: 'RECEIVER',
      title: 'Quyền nhận thông báo',
      groups: [],
    },
  ]);
  const [collapsedKeys, setCollapsedKeys] = useState<Record<string, boolean>>({});
  const toggleCollapse = (key: string) => {
    setCollapsedKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const emitChange = (trees: PermissionTreeNode[]) => {
    // Chỉ lọc các group đã được cấp quyền (đã check)
    const filteredPermissions = trees.reduce(
      (arr, node) =>
        arr.concat(
          node.groups
            .filter((g) => g.checked)
            .map((g) => ({ permissionType: node.type, groupCode: g.code }))
        ),
      new Array<NotificationPermissionRequest>()
    );
    onPermissionChange?.(filteredPermissions);
  };

  const togglePermissionTypeNode = (node: PermissionTreeNode, isNodeChecked: boolean) => {
    const next = permissionTrees.map((p) => {
      if (p.type !== node.type) return p;
      return { ...p, groups: p.groups.map((gr) => ({ ...gr, checked: !isNodeChecked })) };
    });
    setPermissionTrees(next);
    emitChange(next);
  };

  const togglePermissionGroupNode = (
    type: PermissionType,
    groupCode: string,
    isGroupChecked: boolean
  ) => {
    const next = permissionTrees.map((p) => {
      if (p.type !== type) return p;
      return {
        ...p,
        groups: p.groups.map((gr) =>
          gr.code === groupCode ? { ...gr, checked: !isGroupChecked } : gr
        ),
      };
    });
    setPermissionTrees(next);
    emitChange(next);
  };

  // Fetch available groups list
  const groupCodes: string[] = useMemo(() => groups.map((g) => g.code), [groups]);
  const groupByCodeMap: Map<string, GroupResponse> = useMemo(
    () => new Map(groups.map((g) => [g.code, g])),
    [groups]
  );

  // Render tree node function
  const renderPermissionTreeGroupNode = (
    type: PermissionType,
    groupNode: { code: string; checked: boolean }
  ) => {
    const groupCode = groupNode.code;
    const checked = groupNode.checked;
    return (
      <div
        key={`group_${groupNode.code}`}
        className="tree-node-api-item"
        style={{ marginLeft: '16px' }}
      >
        <div className="tree-node-api-left">
          <span className="badge badge-primary" style={{ minWidth: '75px', textAlign: 'center' }}>
            {groupCode}
          </span>
          <span className="tree-node-api-endpoint">
            {groupByCodeMap.get(groupCode)?.name || 'Unknown group'}
          </span>
        </div>
        <div className="tree-node-api-right">
          <input
            type="checkbox"
            className="tree-checkbox api-checkbox"
            checked={checked}
            onChange={() => togglePermissionGroupNode(type, groupCode, checked)}
            title={groupNode.checked ? 'Granted - click to revoke' : 'Not granted - click to grant'}
          />
        </div>
      </div>
    );
  };

  useEffect(() => {
    function syncDataToPermissions() {
      if (!groupCodes.length) return;

      if (!permissions.length) {
        setPermissionTrees((prev) => [
          ...prev.map((node) => ({
            ...node,
            groups: [...groupCodes].map((gCode) => ({ code: gCode, checked: false })),
          })),
        ]);
        return;
      }

      const checkedGroupCodesByType = new Map<PermissionType, Set<string>>();
      for (const pType of ALLOWED_PERMISSION_TYPES) {
        if (!checkedGroupCodesByType.has(pType)) {
          checkedGroupCodesByType.set(pType, new Set());
        }
        for (const permission of permissions) {
          if (permission.permissionType !== pType) continue;
          checkedGroupCodesByType.get(pType)!.add(permission.groupCode);
        }
      }

      const permissionTypeMap = new Map<PermissionType, { code: string; checked: boolean }[]>();

      for (const [type, checkedCodes] of checkedGroupCodesByType) {
        permissionTypeMap.set(
          type,
          groupCodes.map((grCode) => ({
            code: grCode,
            checked: checkedCodes.has(grCode),
          }))
        );
      }

      // console.log(permissionTypeMap);

      setPermissionTrees((prev) => [
        ...prev.map((node) => ({
          ...node,
          groups: permissionTypeMap.get(node.type) || [],
        })),
      ]);
    }

    syncDataToPermissions();
  }, [permissions, groupCodes]);

  return (
    <div>
      <div
        className="tree-container"
        style={{
          maxHeight: '500px',
          overflowY: 'auto',
        }}
      >
        {permissionTrees.map((node) => {
          const nodeKey = `type_${node.type}`;
          const isNodeCollapsed = collapsedKeys[nodeKey];

          const checkedGroups = node.groups.filter((g) => g.checked);
          const isNodeChecked =
            node.groups.length > 0 && checkedGroups.length === node.groups.length;

          const isNodeIndeterminate =
            checkedGroups.length > 0 && checkedGroups.length < node.groups.length;

          return (
            <div key={node.type} className="tree-node-service">
              <div
                className={`tree-node-service-header ${isNodeCollapsed ? 'collapsed' : ''}`}
                onClick={(e) => {
                  if ((e.target as HTMLElement).tagName !== 'INPUT') {
                    toggleCollapse(nodeKey);
                  }
                }}
              >
                <span className="tree-caret">▼</span>
                <span>{node.title || 'Unknown name'}</span>
                <span
                  style={{
                    marginLeft: 'auto',
                    marginRight: '8px',
                    fontSize: '0.8em',
                    fontWeight: 400,
                    color: 'var(--text-muted)',
                  }}
                >
                  {checkedGroups.length}/{node.groups.length}
                </span>
                <input
                  type="checkbox"
                  className="tree-checkbox service-checkbox"
                  ref={(el) => {
                    if (el) el.indeterminate = isNodeIndeterminate;
                  }}
                  checked={isNodeChecked}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => togglePermissionTypeNode(node, isNodeChecked)}
                />
              </div>

              <div className="tree-node-content">
                {node.groups.map((gr) => renderPermissionTreeGroupNode(node.type, gr))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default NotificationTemplateDetailsPermissionTab;
