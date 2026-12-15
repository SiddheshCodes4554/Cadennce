import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("loads timed lyrics over Linux IPC after a miss, without browser fetch or AbortSignal.any", async () => {
  const browserFetch = vi.fn().mockRejectedValue(new Error("Blocked by WebKit"));
  vi.stubGlobal("fetch", browserFetch);
  vi.stubGlobal("AbortSignal", {});
  const urls: string[] = [];
  const host = {
    cadennceReply: undefined as undefined | ((id:number, result:unknown, error:null)=>void),
    webkit: { messageHandlers: { cadennce: { postMessage(payload: string) {
      const [id, command, args] = JSON.parse(payload);
      expect(command).toBe("lyrics");
      urls.push(args.url);
      const row = {id: 1, trackName: "Music", artistName: "Singer", duration: 120,
        syncedLyrics: "[00:01.00]First line\n[00:03.00]Second line"};
      host.cadennceReply!(id, urls.length === 1 ? {status:404} : {status:200,body:JSON.stringify([row])}, null);
    } } } },
  };
  vi.stubGlobal("window", host);
  const { searchLyrics } = await import("./search");
  const { lrclib } = await import("./providers");
  const result = await searchLyrics({id:"linux",title:"Music", artist:"Singer",album:"",durationMs:120000},
    {registry:[lrclib],fresh:true});
  expect(urls[1]).toContain("/api/search?");
  expect(browserFetch).not.toHaveBeenCalled();
  expect(result.timeline?.lines[1]).toMatchObject({text:"Second line",startTime:3000});
});

it("discards a late native response when playback switches tracks", async () => {
  let key = 0;
  const host = {
    cadennceReply: undefined as undefined | ((id:number, result:unknown, error:null)=>void),
    webkit: {messageHandlers:{cadennce:{postMessage(payload:string){key=JSON.parse(payload)[0]}}}},
  };
  vi.stubGlobal("window",host);
  const { linuxRequest } = await import("../linuxDesktop");
  const request = new AbortController();
  const result = linuxRequest("lyrics",{},request.signal);
  request.abort();
  host.cadennceReply!(key, {status:200}, null);
  await expect(result).rejects.toMatchObject({name:"AbortError"});
});
