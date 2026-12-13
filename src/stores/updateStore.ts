import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { isLinuxDesktop, linuxRequest } from "@/services/linuxDesktop";
import { isTauriRuntime } from "@/services/overlay/overlayBridge";

export type UpdateOffer = { version: string; size: number; digest: string };
type Status = "idle" | "checking" | "current" | "available" | "installing" | "check-error" | "install-error";
type UpdateState = {
  status: Status;
  offer: UpdateOffer | null;
  automatic: boolean;
  dismissed: string | null;
  setAutomatic: (enabled: boolean) => void;
  dismiss: () => void;
  check: () => Promise<void>;
  install: () => Promise<void>;
};
const preference = "cadennce:auto-update-checks";
export const supportsUpdates = isLinuxDesktop || isTauriRuntime();

function autoEnabled() {
  try { return localStorage.getItem(preference) !== "off"; } catch { return true; }
}

export const useUpdates = create<UpdateState>((set, get) => ({
  status: "idle",
  offer: null,
  automatic: autoEnabled(),
  dismissed: null,
  setAutomatic: automatic => {
    set({ automatic });
    try { localStorage.setItem(preference, automatic ? "on" : "off"); } catch { /* session only */ }
  },
  dismiss: () => set({ dismissed: get().offer?.version ?? null }),
  check: async () => {
    if (!supportsUpdates || ["checking", "installing"].includes(get().status)) return;
    set({ status: "checking" });
    try {
      const offer = isLinuxDesktop
        ? await linuxRequest<UpdateOffer | null>("check_update")
        : await invoke<UpdateOffer | null>("check_update");
      set({ offer, status: offer ? "available" : "current" });
    } catch {
      set({ status: "check-error", offer: null });
    }
  },
  install: async () => {
    const { offer, status } = get();
    if (!offer || status !== "available") return;
    set({ status: "installing" });
    try {
      if (isLinuxDesktop) await linuxRequest("install_update", { offer });
      else await invoke("install_update", { offer });
      // The native host restarts the app after a successful install.
    } catch {
      set({ status: "install-error", offer: null });
    }
  },
}));
