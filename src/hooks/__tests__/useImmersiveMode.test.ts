import { describe, expect, it } from "vitest";
import { resolveImmersiveKeyAction } from "@/hooks/useImmersiveMode";
import { extractArtworkPalette } from "@/services/immersive/immersiveService";

describe("Immersive Keyboard Shortcuts", () => {
  it("maps Escape, Space, ArrowLeft/Right, S, and C cleanly", () => {
    expect(resolveImmersiveKeyAction({ key: "Escape" })).toBe("exit");
    expect(resolveImmersiveKeyAction({ key: " " })).toBe("toggle-play");
    expect(resolveImmersiveKeyAction({ key: "ArrowLeft" })).toBe("seek-backward");
    expect(resolveImmersiveKeyAction({ key: "ArrowRight" })).toBe("seek-forward");
    expect(resolveImmersiveKeyAction({ key: "s" })).toBe("next-style");
    expect(resolveImmersiveKeyAction({ key: "C" })).toBe("next-composition");
  });

  it("does not intercept ArrowUp/ArrowDown or modifier combinations", () => {
    expect(resolveImmersiveKeyAction({ key: "ArrowUp" })).toBeNull();
    expect(resolveImmersiveKeyAction({ key: "ArrowDown" })).toBeNull();
    expect(
      resolveImmersiveKeyAction({ key: "Escape", ctrlKey: true })
    ).toBeNull();
  });
});

describe("Immersive Artwork Palette", () => {
  it("falls back cleanly when artwork is missing", async () => {
    const palette = await extractArtworkPalette(
      undefined,
      "#f59e0b",
      "#fb7185"
    );
    expect(palette).toEqual({ primary: "#f59e0b", secondary: "#fb7185" });
  });
});
