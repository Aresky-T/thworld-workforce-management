import type { GroupApiPermission } from '@/types/auth.types';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

const GroupDetailsApisTab: React.FC<{
  permissionTrees: GroupApiPermission[];
  handleTogglePermission: (apiIds: string[], isCurrentlyChecked: boolean) => void;
}> = ({ permissionTrees, handleTogglePermission }) => {
  const { t } = useTranslation();
  // Tree collapsed keys state
  const [collapsedKeys, setCollapsedKeys] = useState<Record<string, boolean>>({});

  const toggleCollapse = (key: string) => {
    setCollapsedKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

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
    <div>
      {/* <span className="fw-semibold d-block mb-3">{t('admin.group.rbacTitle')}</span> */}
      {/* <p className="text-muted text-sm mb-3">{t('admin.group.rbacDescription')}</p> */}

      <div
        className="tree-container"
        style={{
          maxHeight: '500px',
          overflowY: 'auto',
        }}
      >
        {permissionTrees.length === 0 ? (
          <div className="empty-state text-center text-muted py-4">
            {t('admin.group.noApisAvailable')}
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
  );
};

export default GroupDetailsApisTab;
