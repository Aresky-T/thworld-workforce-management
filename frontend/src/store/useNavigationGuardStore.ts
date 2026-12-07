import { create } from "zustand";

export interface GuardConfig {
    id: string;
    isDirty: boolean; // Nếu true, sẽ chặn rời đi
    message?: string; // Lời cảnh báo hiển thị trong Popup
    onLeave?: () => void | Promise<void> // Hàm cleanup chạy trước khi thực sự rời đi
}

interface NavigationGuardState {
    guards: Record<string, GuardConfig>;
    /** Đăng ký trạng thái "Dirty" (đang có thay đổi chưa lưu hoặc tác vụ chưa xong) */
    registerGuard: (config: GuardConfig) => void;
    /** Hủy đăng ký trạng thái "Dirty" */
    unregisterGuard: (id: string) => void;
    /** Trả về các đăng ký ở trạng thái "Dirty" */
    getDirtyGuards: () => GuardConfig[];
    /** Kiểm tra có tồn tại trạng thái "Dirty" nào không */
    isAnyGuardDirty: () => boolean;
    /** Callback onLeave trước khi rời đi */
    executeLeaveHandlers: () => Promise<void>;
    /** Lấy item đăng ký theo id  */
    getGuard: (id: string) => GuardConfig | undefined;
    /** Kiểm tra item đã đăng ký có ở trạng thái "Dirty" hay không */
    isGuardDirty: (id: string) => boolean;
}

export const useNavigationGuard = create<NavigationGuardState>((set, get) => ({
    guards: {},
    registerGuard: (config) => {
        set(state => ({ ...state, guards: { ...state.guards, [config.id]: config } }));
    },
    unregisterGuard: (id) => {
        set((state) => {
            if (!state.guards[id]) return state; // Tránh tạo object mới nếu id không tồn tại
            const newGuards = { ...state.guards };
            delete newGuards[id];
            return { guards: newGuards }
        })
    },
    getDirtyGuards: () => {
        const { guards } = get();
        return Object.values(guards).filter(g => g.isDirty);
    },
    isAnyGuardDirty: () => {
        return get().getDirtyGuards?.().length > 0;
    },
    executeLeaveHandlers: async () => {
        const dirtyGuards = get().getDirtyGuards();
        if (!dirtyGuards.length) return;
        await Promise.all(dirtyGuards.map(async (guard) => {
            if (guard.onLeave) {
                try {
                    await guard.onLeave();
                } catch (error) {
                    console.error(`Error executing onLeave for guard ${guard.id}:`, error);
                }
            }
        }))
    },
    getGuard: (id) => get().guards[id],
    isGuardDirty: (id) => Boolean(get().guards[id]?.isDirty)
}));