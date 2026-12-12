import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LyricStage } from "../LyricStage";
import { parseLrc } from "@/engines/lyrics/lrcParser";
import { DEFAULT_ANIMATION_CONFIG, loadLanguageMode, loadLyricStyle, useSettingsStore } from "@/stores/settingsStore";
import { DevelopmentSampleProvider } from "@/services/music/sampleProvider";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { LISTENING_STYLES } from "../types";

describe("Sleeve playback surfaces", () => {
  it.each(LISTENING_STYLES)("keeps %s in sync across preview and compact views", style => {
    const lyrics = parseLrc("[00:00.00]<00:00.00>One <00:02.00>two <00:03.00>three\n[00:04.50]Upcoming line", { trackId:"new",durationMs:5000 });
    lyrics.lines[0].romanization = "Romanized line";
    const render = (positionMs:number,compact:boolean) => renderToStaticMarkup(createElement(LyricStage,{
      lyrics,positionMs,compact,languageMode:"romanization",config:{...DEFAULT_ANIMATION_CONFIG,style}
    }));
    for (const compact of [true,false]) {
      const mid = render(2500,compact);
      expect(mid).toContain('data-cue="new-l-0-w-1"');
      expect(mid).toContain("Romanized line");
      expect(mid).not.toMatch(/score-context|score-line|Upcoming line|Approximate sync/);
      expect(render(3700,compact)).toContain('data-cue="new-l-0-w-2"');
      expect(render(2500,compact)).toBe(mid);
      expect(render(100,compact)).toContain('data-cue="new-l-0-w-0"');
    }
  });

  it("keeps the playing track stable while reordering and honors next and previous",async () => {
    const provider = new DevelopmentSampleProvider();
    provider.move(2,1);
    expect(provider.getCurrentEntry()).toBe(SAMPLE_TRACKS[0]);
    await provider.next();
    expect(provider.getCurrentEntry()).toBe(SAMPLE_TRACKS[2]);
    await provider.previous();
    expect(provider.getCurrentEntry()).toBe(SAMPLE_TRACKS[0]);
  });

  it("reads old style keys and persists the language preference", () => {
    const values = new Map([["cadennce:lyric_style","depth-shift"]]);
    vi.stubGlobal("localStorage",{getItem:(key:string)=>values.get(key),setItem:(k:string,v:string)=>values.set(k,v)});
    const original = useSettingsStore.getState().general;
    try {
      expect(loadLyricStyle()).toBe("typographic-architecture");
      useSettingsStore.getState().setGeneral({languageMode:"romanization"});
      expect(loadLanguageMode()).toBe("romanization");
    } finally {
      useSettingsStore.setState({general:original});
      vi.unstubAllGlobals();
    }
  });
});
