import {
    ShieldAlert, Users, ShieldCheck, AppWindow, Building2,
    MapPin, Bell, Briefcase, Award, Calendar, Clock, Layers,
    LayoutDashboard, Heart, GitPullRequest, User,
    MonitorCog,
    List,
    UserGroup,
    UserShield,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface MenuItemConfig {
    code: string;
    icon: LucideIcon;
    labelKey: string;
    route?: string;
    type: 'MENU_ITEM' | 'MENU_GROUP';
    children?: MenuItemConfig[];
}

export interface PortalConfig {
    code: string;
    labelKey: string;
    basePath: string;
    icon: LucideIcon;
    items: MenuItemConfig[];
}

export const PORTAL_CONFIGS: PortalConfig[] = [
    {
        code: 'PORTAL_ADMIN',
        icon: ShieldAlert,
        labelKey: 'sidebar.portal.admin',
        basePath: '/admin',
        items: [
            {
                code: 'SYSTEM_OPERATION',
                icon: MonitorCog,
                labelKey: 'sidebar.menu.systemOperation',
                type: 'MENU_GROUP',
                children: [
                    { code: 'ACCOUNT_MANAGEMENT', icon: UserShield, labelKey: 'sidebar.menu.accountManagement', type: 'MENU_ITEM', route: '/admin/users' },
                    { code: 'GROUP_MANAGEMENT', icon: UserGroup, labelKey: 'sidebar.menu.groupManagement', type: 'MENU_ITEM', route: '/admin/groups' },
                    { code: 'API_MANAGEMENT', icon: ShieldCheck, labelKey: 'sidebar.menu.apiManagement', type: 'MENU_ITEM', route: '/admin/apis' },
                    { code: 'VIEW_FUNCTION_MANAGEMENT', icon: AppWindow, labelKey: 'sidebar.menu.viewFunctionManagement', type: 'MENU_ITEM', route: '/admin/views' },
                    { code: 'NOTIFICATION_TEMPLATE_MANAGEMENT', icon: Bell, labelKey: 'sidebar.menu.notificationTemplateManagement', type: 'MENU_ITEM', route: '/admin/notification-templates' },
                ]
            },
            {
                code: 'BUSINESS_FEATURES',
                icon: List,
                labelKey: 'sidebar.menu.businessFeatures',
                type: 'MENU_GROUP',
                children: [
                    { code: 'BRANCH_MANAGEMENT', icon: Building2, labelKey: 'sidebar.menu.branchManagement', type: 'MENU_ITEM', route: '/admin/branches' },
                    { code: 'STAFF_MANAGEMENT', icon: Users, labelKey: 'sidebar.menu.staffManagement', type: 'MENU_ITEM', route: '/admin/staffs' },
                    { code: 'POSITION_MANAGEMENT', icon: Briefcase, labelKey: 'sidebar.menu.positionManagement', type: 'MENU_ITEM', route: '/admin/positions' },
                    { code: 'SKILL_MANAGEMENT', icon: Award, labelKey: 'sidebar.menu.skillManagement', type: 'MENU_ITEM', route: '/admin/skills' },
                    { code: 'LOCATION_MANAGEMENT', icon: MapPin, labelKey: 'sidebar.menu.locationManagement', type: 'MENU_ITEM', route: '/admin/locations' },
                ]
            },
        ]
    },
    {
        code: 'PORTAL_MANAGER',
        icon: Users,
        labelKey: 'sidebar.portal.manager',
        basePath: '/manager',
        items: [
            { code: 'BRANCH_SCHEDULE', icon: Calendar, labelKey: 'sidebar.menu.branchSchedule', type: 'MENU_ITEM', route: '/manager/schedule' },
            { code: 'MANAGER_STAFFS_PAGE', icon: Users, labelKey: 'sidebar.menu.managerStaffs', type: 'MENU_ITEM', route: '/manager/staffs' },
            { code: 'MANAGER_SHIFTS_PAGE', icon: Clock, labelKey: 'sidebar.menu.managerShifts', type: 'MENU_ITEM', route: '/manager/shifts' },
            { code: 'MANAGER_ZONES_PAGE', icon: Layers, labelKey: 'sidebar.menu.managerZones', type: 'MENU_ITEM', route: '/manager/zones' },
            { code: 'MANAGER_POSITIONS_PAGE', icon: Briefcase, labelKey: 'sidebar.menu.managerPositions', type: 'MENU_ITEM', route: '/manager/positions' },
            { code: 'MANAGER_SKILLS_PAGE', icon: Award, labelKey: 'sidebar.menu.managerSkills', type: 'MENU_ITEM', route: '/manager/skills' }
        ]
    },
    {
        code: 'PORTAL_STAFF',
        icon: LayoutDashboard,
        labelKey: 'sidebar.portal.staff',
        basePath: '/staff',
        items: [
            { code: 'STAFF_DASHBOARD', icon: LayoutDashboard, labelKey: 'sidebar.menu.staffDashboard', type: 'MENU_ITEM', route: '/staff/dashboard' },
            { code: 'MY_SCHEDULE_PAGE', icon: Calendar, labelKey: 'sidebar.menu.mySchedule', type: 'MENU_ITEM', route: '/staff/schedule' },
            { code: 'STAFF_LEAVE_REQUEST', icon: Layers, labelKey: 'sidebar.menu.staffLeaveRequest', type: 'MENU_ITEM', route: '/staff/leave' },
            { code: 'STAFF_DESIRED_SHIFT_REQUEST', icon: Heart, labelKey: 'sidebar.menu.staffDesiredShiftRequest', type: 'MENU_ITEM', route: '/staff/desired' },
            { code: 'STAFF_SHIFT_SWAP_REQUEST', icon: GitPullRequest, labelKey: 'sidebar.menu.staffShiftSwapRequest', type: 'MENU_ITEM', route: '/staff/swap' },
            { code: 'STAFF_PROFILE', icon: User, labelKey: 'sidebar.menu.staffProfile', type: 'MENU_ITEM', route: '/staff/profile' }
        ]
    }
];
