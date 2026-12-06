import { create } from "zustand";
import type { AppRoute } from "@/types";

interface NavigationState {
  activeRoute: AppRoute;
  sidebarCollapsed: boolean;
  setRoute: (route: AppRoute) => void;
  toggleSidebar: () => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  activeRoute: "home",
  sidebarCollapsed: false,
  setRoute: (activeRoute) => set({ activeRoute }),
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));
