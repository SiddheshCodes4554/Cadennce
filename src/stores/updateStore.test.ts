import { beforeEach, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { useUpdates } from "./updateStore";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
vi.mock("@/services/overlay/overlayBridge", () => ({ isTauriRuntime: () => true }));

const offer = { version: "1.0.0", size: 10, digest: "a".repeat(64) };
const state = useUpdates.getState;
beforeEach(() => {
  vi.resetAllMocks();
  useUpdates.setState({ status: "idle", offer: null, dismissed: null, automatic: true });
});

it("checks once, waits for confirmation and prevents double installation", async () => {
  vi.mocked(invoke).mockResolvedValueOnce(offer);
  await Promise.all([state().check(), state().check()]);
  expect(invoke).toHaveBeenCalledTimes(1);
  expect(invoke).toHaveBeenCalledWith("check_update");
  expect(state().status).toBe("available");
  state().dismiss();
  expect(state().dismissed).toBe(offer.version);
  await Promise.all([state().install(), state().install(), state().check()]);
  expect(invoke).toHaveBeenCalledTimes(2);
  expect(invoke).toHaveBeenLastCalledWith("install_update", { offer });
});

it("clears failed offers and lets the user check manually with automatic checks off", async () => {
  state().setAutomatic(false);
  vi.mocked(invoke).mockResolvedValueOnce(offer).mockRejectedValueOnce(Error("changed"))
    .mockRejectedValueOnce(Error("offline")).mockResolvedValueOnce(null);
  await state().check();
  await state().install();
  expect(state().status).toBe("install-error");
  expect(state().offer).toBeNull();
  await state().install();
  await state().check();
  expect(state().status).toBe("check-error");
  await state().check();
  expect(state().status).toBe("current");
  expect(state().automatic).toBe(false);
});
