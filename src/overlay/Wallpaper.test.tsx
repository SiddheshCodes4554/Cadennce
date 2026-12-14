import { modes, scenery } from "./Landscape";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseLrc } from "@/engines/lyrics/lrcParser";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { Horizon } from "./Wallpaper";

const track = SAMPLE_TRACKS[0].track;
const lyrics = parseLrc("[00:00.00]<00:00.00>Blue <00:01.00>sky\n[00:04.00]Quiet hills // Translation",
  {trackId: track.id, durationMs: 9000});
const render = (positionMs: number, id = track.id) => renderToStaticMarkup(
  <Horizon track={{...track,id}} lyrics={lyrics} positionMs={positionMs} languageMode="bilingual" status="paused" />
);
describe("Horizon wallpaper", () => {
  it("follows real words and seeks while paused", () => {
    expect(render(1200)).toContain('data-lit="true"> sky');
    expect(render(100)).toContain('data-lit="true">Blue');
    expect(render(100)).toContain('data-playing="false"');
  });
  it("keeps translated lines together without invented highlights", () => {
    expect(render(4500)).toContain("Quiet hills");
    expect(render(4500)).toContain("Translation");
    expect(render(4500)).not.toContain("data-lit");
  });
  it("drops stale cues after a track change or the final line", () => {
    expect(render(4500, "other")).not.toContain("Quiet hills");
    expect(render(9500)).not.toContain("Quiet hills");
  });
});

describe("Wallpaper scene selection", () => {
  it("keeps a song's scenery stable across sessions", () => {
    expect(scenery(track, "Auto")).toEqual(scenery({...track, id:"other", title:track.title.toUpperCase()}, "Auto"));
    expect(scenery(track, "Auto").seed).not.toEqual(scenery({...track, title:"Another song"}, "Auto").seed);
  });

  it.each(modes.slice(1))("renders the selected %s scene with synced lyrics", mode => {
    const html = renderToStaticMarkup(<Horizon track={track} lyrics={lyrics} positionMs={1200} status="playing" mode={mode}/>);
    expect(html).toContain('data-scene="' + mode + '"');
    expect(html).toContain('data-lit="true"> sky');
    expect(html).not.toContain("NaN");
  });
});
