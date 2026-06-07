import { create } from 'zustand';

interface LayoutState {
  isSidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  isMobileMenuOpen: boolean;
  toggleMobileMenu: () => void;
  setMobileMenuOpen: (open: boolean) => void;
}

export const useLayoutStore = create<LayoutState>((set) => {
  const initialCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
  return {
    isSidebarCollapsed: initialCollapsed,
    toggleSidebar: () =>
      set((state) => {
        const nextState = !state.isSidebarCollapsed;
        localStorage.setItem('sidebarCollapsed', String(nextState));
        return { isSidebarCollapsed: nextState };
      }),
    setSidebarCollapsed: (collapsed) => {
      localStorage.setItem('sidebarCollapsed', String(collapsed));
      set({ isSidebarCollapsed: collapsed });
    },
    isMobileMenuOpen: false,
    toggleMobileMenu: () => set((state) => ({ isMobileMenuOpen: !state.isMobileMenuOpen })),
    setMobileMenuOpen: (open) => set({ isMobileMenuOpen: open }),
  };
});
