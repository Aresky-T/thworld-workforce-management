import { PORTAL_CONFIGS } from "./menuConfig"

export const STATIC_ROUTE_TITLES: Record<string, string> = {
    '/login': 'auth.login.title',
    '/change-password': 'auth.changePassword.title',
    '/select-role': 'auth.selectRole.title',
    '/select-portal': 'auth.selectPortal.title',
    '/forgot-password': 'auth.forgotPassword.title',
    '/reset-password': 'auth.resetPassword.title',
    '/notifications': 'notifications.page.title',
}

export const getTitleKeyByPath = (path: string): string | null => {
    if (STATIC_ROUTE_TITLES[path]) {
        return STATIC_ROUTE_TITLES[path]
    }

    for (const portal of PORTAL_CONFIGS) {
        for (const item of portal.items) {
            if (item.type === 'MENU_ITEM' && item.route === path) {
                return item.labelKey;
            }
            if (item.type === 'MENU_GROUP' && item.children) {
                const child = item.children.find(c => c.route === path);
                if (child) return child.labelKey;
            }
        }
    }
    return null;
}