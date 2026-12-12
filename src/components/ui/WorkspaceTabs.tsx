import { isLinuxDesktop } from "@/services/linuxDesktop";
import { useNavigationStore } from "@/stores/navigationStore";
import type { AppRoute } from "@/types";

const groups = [
  [ ["studio", "Live preview"], ["gallery", "Style gallery"], ["lyrics-lab", "Lyrics diagnostics"] ],
  [ ["settings", "Playback & lyrics"], ["themes", "Appearance"], ["overlay", "Desktop overlay"] ],
] as const satisfies readonly (readonly (readonly [AppRoute, string])[])[];

export function WorkspaceTabs({ route }: { route: AppRoute }) {
  const navigate = useNavigationStore(state => state.setRoute);
  const group = groups.find(items => items.some(([item]) => item === route));
  if (!group) return null;
  return <nav className="workspace-tabs" aria-label={group === groups[0] ? "Studio pages" : "Settings pages"}>
    {group.filter(([item]) => !isLinuxDesktop || item !== "overlay").map(([item, label]) => <button type="button" key={item} aria-current={item === route ? "page" : undefined}
      onClick={() => navigate(item)}>{label}</button>)}
  </nav>;
}
