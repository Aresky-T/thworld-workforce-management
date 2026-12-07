import apis from "@/apis";
import type { StaffDetails } from "@/types/staff.types";
import toast from "react-hot-toast";
import { create } from "zustand";

interface StaffState {
    id: string | null;
    branchId: string | null;
    branchCode: string | null;
    details: StaffDetails | null;
    isDetailLoading: boolean;
    setDetails: (details: StaffDetails | null) => void;
    loadDetails: (staffId: string) => Promise<void>;
    loadDetailsByCode: (code: string) => Promise<void>;
    loadDetailsByAccountId: (accountId: string) => Promise<void>;
    clear: () => void;
}

export const useStaffStore = create<StaffState>((set, get) => ({
    id: null,
    branchId: null,
    branchCode: null,
    details: null,
    isDetailLoading: false,
    setDetails: (details) => set({ details }),
    loadDetails: async (staffId: string) => {
        const { details, isDetailLoading } = get();
        if (isDetailLoading || (details && details.id === staffId)) {
            return;
        }
        try {
            set({ isDetailLoading: true });
            const staffDetailsRes = await apis.common.getStaffById(staffId);
            const staffDetails = staffDetailsRes.data.data;
            set({
                id: staffId,
                branchId: staffDetails?.branch?.id || null,
                branchCode: staffDetails?.branch?.code || null,
                details: staffDetails,
                isDetailLoading: false
            });
        } catch (err: any) {
            toast.error('Lỗi tải thông tin nhân viên: ' + (err.error?.message || err.message || 'Unknown error'));
        } finally {
            set({ isDetailLoading: false });
        }
    },
    loadDetailsByCode: async (code: string) => {
        const { details, isDetailLoading } = get();
        if (isDetailLoading || (details && details.code === code)) {
            return;
        }
        try {
            set({ isDetailLoading: true });
            const staffDetailsRes = await apis.common.getStaffByCode(code);
            const staffDetails = staffDetailsRes.data.data;
            set({
                id: staffDetails?.id || null,
                branchId: staffDetails?.branch?.id || null,
                branchCode: staffDetails?.branch?.code || null,
                details: staffDetails,
                isDetailLoading: false
            });
        } catch (err: any) {
            toast.error('Lỗi tải thông tin nhân viên: ' + (err.error?.message || err.message || 'Unknown error'));
        } finally {
            set({ isDetailLoading: false });
        }
    },
    loadDetailsByAccountId: async (accountId: string) => {
        const { details, isDetailLoading } = get();
        if (isDetailLoading || details) {
            return;
        }
        try {
            set({ isDetailLoading: true });
            const staffDetailsRes = await apis.common.getStaffByAccountId(accountId);
            const staffDetails = staffDetailsRes.data.data;
            set({
                id: staffDetails?.id || null,
                branchId: staffDetails?.branch?.id || null,
                branchCode: staffDetails?.branch?.code || null,
                details: staffDetails,
                isDetailLoading: false
            });
        } catch (err: any) {
            toast.error('Lỗi tải thông tin nhân viên: ' + (err.error?.message || err.message || 'Unknown error'));
        } finally {
            set({ isDetailLoading: false });
        }
    },
    clear: () => {
        set({
            id: null,
            branchId: null,
            branchCode: null,
            details: null,
            isDetailLoading: false
        });
    }
}));