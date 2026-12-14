import { Orbit, ListMusic, GalleryVerticalEnd, AudioLines, LibraryBig, Maximize, PanelLeftClose, PanelLeftOpen, Settings2, SlidersHorizontal } from "lucide-react";
import { useNavigationStore } from "@/stores/navigationStore";
import type { AppRoute } from "@/types";

const destinations = [
  { route: "now-playing", label: "Now Playing", icon: AudioLines, matches: ["home", "now-playing"] },
  { route: "library", label: "Library", icon: LibraryBig, matches: ["library"] },
  { route: "queue", label: "Queue", icon: ListMusic, matches: ["queue"] },
  { route: "studio", label: "Lyrics Studio", icon: SlidersHorizontal, matches: ["studio", "lyrics-lab"] },
  { route: "visualizer", label: "Visualizer", icon: Orbit, matches: ["visualizer"] },
  { route: "gallery", label: "Gallery", icon: GalleryVerticalEnd, matches: ["gallery"] },
  { route: "settings", label: "Settings", icon: Settings2, matches: ["settings", "themes", "overlay"] },
] satisfies { route: AppRoute; label: string; icon: typeof AudioLines; matches: AppRoute[] }[];

export function Sidebar() {
  const route = useNavigationStore(state => state.activeRoute);
  const collapsed = useNavigationStore(state => state.sidebarCollapsed);
  const navigate = useNavigationStore(state => state.setRoute);
  const toggle = useNavigationStore(state => state.toggleSidebar);
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <nav className="app-rail" aria-label="Primary navigation" data-collapsed={collapsed}>
      <div className="app-rail-links">
        {destinations.map(({ route: destination, label, icon: Icon, matches }, index) => (
          <button key={destination} type="button" className="app-rail-link" title={label} aria-label={label}
            aria-current={matches.some(item => item === route) ? "page" : undefined} onClick={() => navigate(destination)}>
            <small aria-hidden="true">0{index + 1}</small><Icon size={19} aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
      </div>
      <div className="app-rail-links app-rail-utilities">
        <button type="button" className="app-rail-link" title="Immersive view (F11)" aria-label="Immersive view" onClick={() => navigate("immersive")}>
          <Maximize size={19} aria-hidden="true" /><span>Immersive</span>
        </button>
        <button type="button" className="app-rail-link" title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} onClick={toggle}>
          <CollapseIcon size={19} aria-hidden="true" /><span>Collapse</span>
        </button>
      </div>
    </nav>
  );
}
