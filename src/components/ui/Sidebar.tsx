import React from "react";
import {
  Disc3,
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
  { id: "home", label: "Now Playing", icon: Disc3 },
  { id: "studio", label: "Lyrics Studio", icon: Sparkles },
  { id: "gallery", label: "Animation Gallery", icon: LayoutGrid },
  { id: "immersive", label: "Immersive Mode", icon: Maximize2 },
];

const SECONDARY_NAV: NavItem[] = [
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
        title={collapsed ? item.label : undefined}
        className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
          isActive
            ? "text-white"
            : "text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.035]"
        } ${collapsed ? "justify-center px-0" : ""}`}
      >
        {isActive && (
          <motion.div
            layoutId="cadennce-nav-pill"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="absolute inset-0 rounded-xl bg-white/[0.08] border border-white/[0.08]"
          />
        )}
        <Icon
          className={`relative z-10 w-[17px] h-[17px] shrink-0 transition-colors ${
            isActive ? "text-amber-400" : "text-zinc-500 group-hover:text-zinc-200"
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
      className={`shrink-0 flex flex-col justify-between border-r border-white/[0.05] bg-[#08080c]/60 backdrop-blur-2xl transition-all duration-300 z-20 ${
        collapsed ? "w-[64px]" : "w-[208px]"
      }`}
    >
      <div className="p-2.5 space-y-5 overflow-y-auto pt-4">
        <div className="space-y-1">{PRIMARY_NAV.map(renderItem)}</div>
        <div className="mx-2 border-t border-white/[0.06]" />
        <div className="space-y-1">{SECONDARY_NAV.map(renderItem)}</div>
      </div>

      <div className="p-2.5 border-t border-white/[0.05]">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04] transition-colors cursor-pointer"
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
