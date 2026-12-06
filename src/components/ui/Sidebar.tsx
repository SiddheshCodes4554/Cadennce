import React from "react";
import {
  Disc3,
  FlaskConical,
  Library,
  AudioLines,
  Sparkles,
  LayoutGrid,
  Layers,
  Maximize2,
  Palette,
  Settings,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { motion } from "framer-motion";
import { useNavigationStore } from "@/stores/navigationStore";
import type { AppRoute } from "@/types";

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { id: "home", label: "Listening", icon: Disc3 },
  { id: "now-playing", label: "Now Playing", icon: AudioLines },
  { id: "library", label: "Library", icon: Library },
  { id: "studio", label: "Lyrics Studio", icon: Sparkles },
  { id: "gallery", label: "Animation Gallery", icon: LayoutGrid },
  { id: "immersive", label: "Immersive Mode", icon: Maximize2 },
];

const SECONDARY_NAV: NavItem[] = [
  { id: "lyrics-lab", label: "Lyrics Lab", icon: FlaskConical },
  { id: "overlay", label: "Desktop Overlay", icon: Layers },
  { id: "themes", label: "Appearance", icon: Palette },
  { id: "settings", label: "Settings", icon: Settings },
];

export const Sidebar: React.FC = () => {
  const activeRoute = useNavigationStore((s) => s.activeRoute);
  const collapsed = useNavigationStore((s) => s.sidebarCollapsed);
  const setRoute = useNavigationStore((s) => s.setRoute);
  const toggleSidebar = useNavigationStore((s) => s.toggleSidebar);

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeRoute === item.id;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => setRoute(item.id)}
        aria-label={item.label}
        title={item.label}
        aria-current={isActive ? "page" : undefined}
        className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
          isActive
            ? "text-[var(--cad-text)]"
            : "text-[var(--cad-muted)] hover:text-[var(--cad-text)] hover:bg-[var(--cad-pill)]"
        } ${collapsed ? "justify-center px-0" : ""}`}
      >
        {isActive && (
          <motion.div
            layoutId="cadennce-nav-pill"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="absolute inset-0 rounded-xl bg-[var(--cad-pill-hover)] border border-[var(--cad-border)]"
          />
        )}
        <Icon
          className={`relative z-10 w-[17px] h-[17px] shrink-0 transition-colors ${
            isActive
              ? "text-[var(--cad-accent)]"
              : "text-[var(--cad-muted)] group-hover:text-[var(--cad-text)]"
          }`}
        />
        {!collapsed && (
          <span className="relative z-10 truncate">{item.label}</span>
        )}
      </button>
    );
  };

  return (
    <aside
      aria-label="Primary navigation"
      className={`shrink-0 flex flex-col justify-between border-r border-[var(--cad-border)] bg-[var(--cad-surface)]/65 backdrop-blur-2xl transition-all duration-300 z-20 ${
        collapsed ? "w-[64px]" : "w-[210px]"
      }`}
    >
      <div className="p-2.5 space-y-5 overflow-y-auto pt-4">
        <div className="space-y-1">{PRIMARY_NAV.map(renderItem)}</div>
        <div className="mx-2 border-t border-[var(--cad-border)]" />
        <div className="space-y-1">{SECONDARY_NAV.map(renderItem)}</div>
      </div>

      <div className="p-2.5 border-t border-[var(--cad-border)] mb-[76px]">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs text-[var(--cad-muted)] hover:text-[var(--cad-text)] hover:bg-[var(--cad-pill)] transition-colors cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Compact</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
