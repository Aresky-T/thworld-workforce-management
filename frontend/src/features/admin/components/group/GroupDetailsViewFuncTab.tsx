import type { GroupViewFuncPermission } from '@/types/auth.types';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ViewFuncTreeNode extends GroupViewFuncPermission {
  children: ViewFuncTreeNode[];
}

interface PortalTreeGroup {
  portalId: string;
  portalCode: string;
  portalNameVi: string;
  portalNameEn: string;
  portalIcon: string | null;
  rootNodes: ViewFuncTreeNode[];
  allFunctionIds: string[];
}

const GroupDetailsViewFuncTab: React.FC<{
  permissionTrees: GroupViewFuncPermission[];
  togglePermission: (funcIds: string[], isCurrentlyMapped: boolean) => void;
}> = ({ permissionTrees, togglePermission }) => {
  const { t, i18n } = useTranslation();

  const [collapsedKeys, setCollapsedKeys] = useState<Record<string, boolean>>({});
  const toggleViewCollapse = (key: string) => {
    setCollapsedKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const viewFuncTree = useMemo(() => {
    // Group all view functions by portal id
    const portalMap: Record<string, PortalTreeGroup & { allFunctions: GroupViewFuncPermission[] }> =
      {};
    permissionTrees.forEach((func) => {
      if (!func.portalId) return;
      if (!portalMap[func.portalId]) {
        portalMap[func.portalId] = {
          portalId: func.portalId,
          portalCode: func.portalCode,
          portalNameVi: func.portalNameVi,
          portalNameEn: func.portalNameEn,
          portalIcon: func.portalIcon,
          rootNodes: [],
          allFunctionIds: [],
          allFunctions: [],
        };
      }

      portalMap[func.portalId].allFunctions.push(func);
      portalMap[func.portalId].allFunctionIds.push(func.id);
    });

    // Build tree per portal
    return Object.values(portalMap).map((portal) => {
      const nodeMap: Record<string, ViewFuncTreeNode> = {};
      portal.allFunctions.forEach((func) => {
        nodeMap[func.id] = { ...func, children: [] };
      });
      const roots: ViewFuncTreeNode[] = [];
      portal.allFunctions.forEach((func) => {
        const node = nodeMap[func.id];
        if (func.parentId && nodeMap[func.parentId]) {
          nodeMap[func.parentId].children.push(node);
        } else {
          roots.push(node);
        }
      });

      const sortNodes = (nodes: ViewFuncTreeNode[]) => {
        nodes.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        nodes.forEach((node) => sortNodes(node.children));
      };
      sortNodes(roots);
      return {
        ...portal,
        rootNodes: roots,
      };
    });
  }, [permissionTrees]);

  const getNodeAndDescendantIds = (node: ViewFuncTreeNode): string[] => {
    let ids = [node.id];
    if (node.children && node.children.length > 0) {
      node.children.forEach((child) => {
        ids = ids.concat(getNodeAndDescendantIds(child));
      });
    }
    return ids;
  };

  const renderViewFuncNode = (node: ViewFuncTreeNode, level = 0) => {
    const nodeKey = `node_${node.id}`;
    const isNodeCollapsed = collapsedKeys[nodeKey];
    const nodeAllIds = getNodeAndDescendantIds(node);
    const checkedInNode = nodeAllIds.filter((id) =>
      permissionTrees.some((f) => f.id === id && f.mapped)
    );

    const isNodeChecked = nodeAllIds.length > 0 && checkedInNode.length === nodeAllIds.length;
    const isNodeIndeterminate =
      checkedInNode.length > 0 && checkedInNode.length < nodeAllIds.length;

    const hasChildren = node.children && node.children.length > 0;
    const isMenuGroup = node.funcType === 'MENU_GROUP' || hasChildren;

    const displayName =
      i18n.language === 'en' ? node.nameEn || node.nameVi : node.nameVi || node.nameEn;

    if (isMenuGroup) {
      return (
        <div
          key={node.id}
          className="tree-node-controller"
          style={{ marginLeft: level > 0 ? `${level * 16}px` : 0 }}
        >
          <div
            className={`tree-node-controller-header ${isNodeCollapsed ? 'collapsed' : ''}`}
            onClick={(e) => {
              if ((e.target as HTMLElement).tagName !== 'INPUT') {
                toggleViewCollapse(nodeKey);
              }
            }}
          >
            <span className="tree-caret">▼</span>
            <span>{displayName}</span>
            {node.code && (
              <span
                style={{
                  fontSize: '0.8em',
                  color: 'var(--text-muted)',
                  marginLeft: '8px',
                }}
              >
                ({node.code})
              </span>
            )}
            <span
              style={{
                marginLeft: 'auto',
                marginRight: '8px',
                fontSize: '0.8em',
                fontWeight: 400,
                color: 'var(--text-muted)',
              }}
            >
              {checkedInNode.length}/{nodeAllIds.length}
            </span>
            <input
              type="checkbox"
              className="tree-checkbox controller-checkbox"
              ref={(el) => {
                if (el) el.indeterminate = isNodeIndeterminate;
              }}
              checked={isNodeChecked}
              onClick={(e) => e.stopPropagation()}
              onChange={() => togglePermission(nodeAllIds, isNodeChecked)}
            />
          </div>

          <div className="tree-node-content">
            {hasChildren ? (
              node.children.map((child) => renderViewFuncNode(child, level + 1))
            ) : (
              <div
                className="text-muted text-sm py-1 px-3"
                style={{ fontStyle: 'italic', fontSize: '0.85rem' }}
              >
                (Không có chức năng con)
              </div>
            )}
          </div>
        </div>
      );
    }

    // Leaf MENU_ITEM node
    const isMapped = permissionTrees.some((f) => f.id === node.id && f.mapped);

    return (
      <div
        key={node.id}
        className="tree-node-api-item"
        style={{ marginLeft: level > 0 ? `${level * 16}px` : 0 }}
      >
        <div className="tree-node-api-left">
          <span className="badge badge-primary" style={{ minWidth: '75px', textAlign: 'center' }}>
            {t(`admin.viewFunction.funcType.${node.funcType}`)}
          </span>
          <span className="tree-node-api-endpoint">{displayName}</span>
          {node.routePath && (
            <span className="tree-node-api-description" style={{ fontFamily: 'monospace' }}>
              {node.routePath}
            </span>
          )}
          {node.code && (
            <span className="tree-node-api-description" style={{ color: 'var(--text-muted)' }}>
              ({node.code})
            </span>
          )}
        </div>
        <div className="tree-node-api-right">
          <input
            type="checkbox"
            className="tree-checkbox api-checkbox"
            checked={isMapped}
            onChange={() => togglePermission([node.id], isMapped)}
            title={isMapped ? 'Granted - click to revoke' : 'Not granted - click to grant'}
          />
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* <span className="fw-semibold d-block mb-3">{t('admin.group.viewRbacTitle')}</span> */}
      {/* <p className="text-muted text-sm mb-3">{t('admin.group.viewRbacDescription')}</p> */}
      <div
        className="tree-container"
        style={{
          maxHeight: '500px',
          overflowY: 'auto',
        }}
      >
        {viewFuncTree.length === 0 ? (
          <div className="empty-state text-center text-muted py-4">
            {t('admin.group.noViewFuncsAvailable')}
          </div>
        ) : (
          viewFuncTree.map((portal) => {
            const portalKey = `portal_${portal.portalId}`;
            const isPortalCollapsed = collapsedKeys[portalKey];

            const checkedInPortal = portal.allFunctions.filter((f) =>
              permissionTrees.some((v) => v.id === f.id && v.mapped)
            );
            const isPortalChecked =
              portal.allFunctionIds.length > 0 &&
              checkedInPortal.length === portal.allFunctionIds.length;
            const isPortalIndeterminate =
              checkedInPortal.length > 0 && checkedInPortal.length < portal.allFunctionIds.length;

            const portalDisplayName =
              i18n.language === 'en'
                ? portal.portalNameEn || portal.portalNameVi || portal.portalCode
                : portal.portalNameVi || portal.portalNameEn || portal.portalCode;

            return (
              <div key={portal.portalId} className="tree-node-service">
                <div
                  className={`tree-node-service-header ${isPortalCollapsed ? 'collapsed' : ''}`}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).tagName !== 'INPUT') {
                      toggleViewCollapse(portalKey);
                    }
                  }}
                >
                  <span className="tree-caret">▼</span>
                  <span>{portalDisplayName}</span>
                  <span
                    style={{
                      marginLeft: 'auto',
                      marginRight: '8px',
                      fontSize: '0.8em',
                      fontWeight: 400,
                      color: 'var(--text-muted)',
                    }}
                  >
                    {checkedInPortal.length}/{portal.allFunctionIds.length}
                  </span>
                  <input
                    type="checkbox"
                    className="tree-checkbox service-checkbox"
                    ref={(el) => {
                      if (el) el.indeterminate = isPortalIndeterminate;
                    }}
                    checked={isPortalChecked}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() =>
                      togglePermission(portal.allFunctionIds, isPortalChecked)
                    }
                  />
                </div>

                <div className="tree-node-content">
                  {portal.rootNodes.map((node) => renderViewFuncNode(node, 1))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default GroupDetailsViewFuncTab;
