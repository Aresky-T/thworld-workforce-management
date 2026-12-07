import { create } from 'zustand';
import { PORTAL_CONFIGS, type PortalConfig, type MenuItemConfig } from '@/config/menuConfig';

interface MenuState {
    // Portals configuration (static)
    config: PortalConfig[];

    // Permission data từ API
    permittedCodes: string[];
    isMenuLoaded: boolean;

    // Derived: portals mà user có quyền (có ít nhất 1 menu item permitted)
    permittedPortals: Record<string, string[]>;

    // Active portal selection
    activePortalCode: string | null;

    // Collapsible state cho MENU_GROUP
    collapsedGroups: Record<string, boolean>;

    // Actions
    setPermittedCodes: (codes: string[]) => void;
    setPermittedPortals: (portalMap: Record<string, string[]>) => void;
    setActivePortalCode: (portalCode: string) => void;
    setGroupCollapse: (groupCode: string, isCollapsed: boolean) => void;
    clearMenu: () => void;

    // Selectors
    getActivePortalMenuItems: () => MenuItemConfig[];
}

export const useMenuStore = create<MenuState>((set, get) => ({
    config: PORTAL_CONFIGS,
    permittedCodes: [],
    isMenuLoaded: false,
    permittedPortals: {},
    activePortalCode: localStorage.getItem('activePortalCode'),
    collapsedGroups: {},

    setPermittedPortals: (portalMap) => {
        set({ isMenuLoaded: true, permittedPortals: portalMap });
    },

    setPermittedCodes: (codes) => {
        // const permittedPortals = PORTAL_CONFIGS.filter((portal) =>
        //     portal.items.some((item) => (item.type === 'MENU_ITEM' && codes.includes(item.code))
        //         || (item.type === 'MENU_GROUP' && item.children?.some((child) => codes.includes(child.code)))
        //     ));
        set({ permittedCodes: codes, isMenuLoaded: true });
    },

    setActivePortalCode: (portalCode) => {
        if (portalCode) {
            localStorage.setItem('activePortalCode', portalCode);
        } else {
            localStorage.removeItem('activePortalCode');
        }
        set({ activePortalCode: portalCode });
    },

    setGroupCollapse: (groupCode, isCollapsed) => {
        set((state) => ({
            collapsedGroups: {
                ...state.collapsedGroups,
                [groupCode]: isCollapsed,
            },
        }));
    },

    clearMenu: () => {
        localStorage.removeItem('activePortalCode');
        set({
            permittedCodes: [],
            isMenuLoaded: false,
            permittedPortals: {},
            activePortalCode: null,
            collapsedGroups: {},
        });
    },

    getActivePortalMenuItems: () => {
        const { config, permittedPortals, activePortalCode } = get();
        if (!activePortalCode) return [];
        const activePortal = config.find((portal) => portal.code === activePortalCode);
        if (!activePortal) return [];

        const portalViewFunctionCodes: string[] = permittedPortals[activePortalCode] || [];

        return activePortal.items.map((item) => {
            if (item.type === 'MENU_ITEM') {
                return portalViewFunctionCodes.includes(item.code) ? item : null;
            }
            if (item.type === 'MENU_GROUP') {
                const validChildren = (item.children || []).filter((child) => portalViewFunctionCodes.includes(child.code));
                if (validChildren.length > 0) {
                    return {
                        ...item,
                        children: validChildren,
                    };
                }
            }
            return null;
        }).filter((item): item is MenuItemConfig => item !== null);
    },
}));