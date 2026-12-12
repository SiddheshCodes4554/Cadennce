import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Turntable } from "./Turntable";
import { CompositionSwitcher } from "./CompositionSwitcher";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";

describe("Vinyl only", () => {
  it("appears in the immersive layout selector", () => {
    const html = renderToStaticMarkup(createElement(CompositionSwitcher, {
      composition: "vinyl", onChange: () => {},
    }));
    expect(html).toContain('value="vinyl" selected="">Vinyl only');
  });

  it("offers a separate edge-to-edge layout", () => {
    const html = renderToStaticMarkup(createElement(CompositionSwitcher, {
      composition: "vinyl-full", onChange: () => {},
    }));
    expect(html).toContain('value="vinyl-full" selected="">Vinyl fullscreen');
  });

  it.each([true, false])("reflects the transport state when playing is %s", playing => {
    const track = { ...SAMPLE_TRACKS[0].track, artworkDataUrl: "data:image/png;base64,AA==" };
    const html = renderToStaticMarkup(createElement(Turntable, { track, playing }));
    expect(html).toContain('data-playing="' + playing + '"');
    expect(html).toContain(track.artworkDataUrl);
    expect(html).toContain("turntable-disc");
    expect(html).toContain("turntable-arm");
  });

  it("has a stationary label when no track is connected", () => {
    const html = renderToStaticMarkup(createElement(Turntable, { track: null, playing: false }));
    expect(html).toContain('data-playing="false"');
    expect(html).toContain("SIDE A");
  });
});
