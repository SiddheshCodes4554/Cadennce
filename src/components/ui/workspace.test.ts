import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import App from "@/App";
import type { AppRoute } from "@/types";

const navigation = vi.hoisted(() => ({
  activeRoute: "now-playing" as AppRoute, sidebarCollapsed: false, setRoute: vi.fn(), toggleSidebar: vi.fn(),
}));
vi.mock("@/stores/navigationStore", () => ({
  useNavigationStore: (selector: (state: typeof navigation) => unknown) => selector(navigation),
}));

describe("Cadennce workspace navigation", () => {
  it.each<[AppRoute, string, string]>([
    ["now-playing", "Now playing", "Primary navigation"],
    ["queue", "Queue", "Primary navigation"],
    ["library", "Library", "Library sections"],
    ["studio", "Lyrics Studio", "Studio pages"],
    ["visualizer", "Visualizer", "Primary navigation"],
    ["gallery", "Style gallery", "Studio pages"],
    ["lyrics-lab", "Lyrics diagnostics", "Studio pages"],
    ["settings", "Playback &amp; lyrics", "Settings pages"],
    ["themes", "Appearance", "Settings pages"],
    ["overlay", "Desktop Overlay", "Settings pages"],
    ["immersive", "Immersive layout", "data-immersive-transport"],
  ])("renders the %s view with its navigation or controls", (route, label, chrome) => {
    navigation.activeRoute = route;
    const markup = renderToStaticMarkup(createElement(App));
    expect(markup).toContain(`data-page="${route}"`);
    expect(markup).toContain(label);
    expect(markup).toContain(chrome);
  });
});
