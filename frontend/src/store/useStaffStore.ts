import apis from "@/apis";
import type { StaffDetails } from "@/types/staff.types";
import toast from "react-hot-toast";
import { create } from "zustand";

interface StaffState {
    details: StaffDetails | null;
    isDetailLoading: boolean;
    setDetails: (details: StaffDetails | null) => void;
    loadDetails: (staffId: string) => Promise<void>;
    loadDetailsByCode: (code: string) => Promise<void>;
    clear: () => void;
}

export const useStaffStore = create<StaffState>((set) => ({
    details: null,
    isDetailLoading: false,
    setDetails: (details) => set({ details }),
    loadDetails: async (staffId: string) => {
        try {
            set({ isDetailLoading: true });
            const staffDetailsRes = await apis.common.getStaffById(staffId);
            set({ details: staffDetailsRes.data.data, isDetailLoading: false });
        } catch (err: any) {
            toast.error('Lỗi tải thông tin nhân viên: ' + (err.error?.message || err.message || 'Unknown error'));
        } finally {
            set({ isDetailLoading: false });
        }
    },
    loadDetailsByCode: async (code: string) => {
        try {
            set({ isDetailLoading: true });
            const staffDetailsRes = await apis.common.getStaffByCode(code);
            set({ details: staffDetailsRes.data.data, isDetailLoading: false });
        } catch (err: any) {
            toast.error('Lỗi tải thông tin nhân viên: ' + (err.error?.message || err.message || 'Unknown error'));
        } finally {
            set({ isDetailLoading: false });
        }
    },
    clear: () => {
        set({ details: null, isDetailLoading: false });
    }
}));