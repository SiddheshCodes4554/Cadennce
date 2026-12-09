import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePlayerStore } from "@/stores/playerStore";
import { searchLyrics, type SearchResult } from "@/services/lyrics/search";
import { SYNC_LABEL } from "@/services/lyrics/contracts";
import { benchmarkTracks, runBenchmark } from "@/services/lyrics/benchmark";
import { getTimelineSnapshot } from "@/engines/lyrics/timeline";

const field = "w-full rounded-sm border border-[var(--cad-border-strong)] bg-[var(--cad-surface)] px-3 py-2";
const button = "glass-pill rounded-sm px-4 py-2 text-sm disabled:opacity-40";

export function LyricsLabPage() {
  const track = usePlayerStore(state => state.track);
  const [title, setTitle] = useState(track.title);
  const [artist, setArtist] = useState(track.artist);
  const [album, setAlbum] = useState(track.album);
  const [duration, setDuration] = useState(track.durationMs > 0 ? String(Math.round(track.durationMs / 1000)) : "");
  const [fresh, setFresh] = useState(false);
  const [result, setResult] = useState<SearchResult>();
  const [index, setIndex] = useState(-1);
  const [position, setPosition] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [benchmark, setBenchmark] = useState<unknown[]>([]);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);
  function start() {
    request.current?.abort();
    const next = new AbortController();
    request.current = next;
    setBusy(true);
    setNotice("");
    return next;
  }
  function finish(current: AbortController) {
    if (request.current === current && !current.signal.aborted) setBusy(false);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !artist.trim()) return;
    const current = start();
    setResult(undefined);
    setBenchmark([]);
    setPosition(0);
    setIndex(-1);
    try {
      const found = await searchLyrics({
        id: "lab", title: title.trim(), artist: artist.trim(), album: album.trim(),
        durationMs: Number(duration) * 1000,
      }, { fresh, includeCandidates: true, signal: current.signal });
      if (!current.signal.aborted) setResult(found);
    } catch {
      if (!current.signal.aborted) setNotice("Lookup failed.");
    } finally { finish(current); }
  }
  async function measure() {
    const current = start();
    setResult(undefined);
    setBenchmark([]);
    try {
      await runBenchmark(current.signal, row => setBenchmark(previous => [...previous, row]));
    } catch {
      if (!current.signal.aborted) setNotice("Benchmark stopped after an unexpected error.");
    } finally { finish(current); }
  }
  const candidate = index < 0 ? result?.selected : result?.candidates[index];
  const timeline = candidate?.timeline;
  const snapshot = timeline ? getTimelineSnapshot(timeline, position) : undefined;
  async function copy() {
    const report = benchmark.length ? benchmark : {
      ...result, timeline: undefined,
      selected: result?.selected ? { ...result.selected, timeline: undefined } : undefined,
      candidates: result?.candidates.map(item => ({ ...item, timeline: undefined })),
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      setNotice("Diagnostics copied.");
    } catch { setNotice("Clipboard unavailable."); }
  }
  return (
    <div className="workspace-scroll">
      <div className="workspace-content settings-content">
        <header className="workspace-heading"><div><h1>Lyrics diagnostics</h1><p>Compare sources, recording matches, and timing for a track.</p></div></header>
        <form onSubmit={submit} className="settings-section diagnostics-form grid gap-4 p-5 sm:grid-cols-2">
          <label>Song title<input className={field} value={title} onChange={e => setTitle(e.target.value)} required /></label>
          <label>Artist<input className={field} value={artist} onChange={e => setArtist(e.target.value)} required /></label>
          <label>Album<input className={field} value={album} onChange={e => setAlbum(e.target.value)} /></label>
          <label>Duration in seconds<input className={field} type="number" min="0" step="1" value={duration} onChange={e => setDuration(e.target.value)} /></label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button className={button} type="submit" disabled={busy}>Search sources</button>
            <label><input type="checkbox" checked={fresh} onChange={e => setFresh(e.target.checked)} /> Refresh from sources</label>
            <button className={button} type="button" disabled={busy} onClick={() => void measure()}>Run {benchmarkTracks.length}-track benchmark</button>
            {busy && <button className={button} type="button" onClick={() => { request.current?.abort(); setBusy(false); }}>Cancel</button>}
            <button className={button} type="button" disabled={!result && !benchmark.length} onClick={() => void copy()}>Copy diagnostics</button>
          </div>
        </form>
        <p role="status">{notice || (busy ? "Querying lyrics sources…" : result?.selectionReason || result?.errorMessage || (result ? "No matching lyrics found." : ""))}</p>
        {result?.diagnostics.length ? <ul className="grid gap-2 sm:grid-cols-2">{result.diagnostics.map(item =>
          <li key={item.provider} className="border-b border-[var(--cad-border)] py-2 text-sm">
            <strong>{item.provider}</strong> · {item.result} · {item.latencyMs} ms {item.detail}
          </li>)}</ul> : null}
        {!!result?.candidates.length && <label>Candidate
          <select className={field} value={index} onChange={e => { setIndex(Number(e.target.value)); setPosition(0); }}>
            <option value={-1}>Selected recording</option>
            {result.candidates.map((item, i) => <option key={i} value={i}>
              {item.metadata.attribution} · {item.metadata.title} · {item.quality ? SYNC_LABEL[item.quality] : "Rejected"}
              {" · "}{item.score.toFixed(1)} {item.reason}
            </option>)}
          </select>
        </label>}
        {candidate && <section className="space-y-3 border-t border-[var(--cad-border)] pt-5">
          <h2 className="font-editorial text-3xl">{candidate.metadata.attribution} · {candidate.metadata.title}</h2>
          <p>{candidate.quality && SYNC_LABEL[candidate.quality]} · {candidate.lines} vocal lines · Match score {candidate.score.toFixed(1)}</p>
          {candidate.reason && <p>{candidate.reason}</p>}
          <dl className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {Object.entries(candidate.breakdown).map(([part, score]) => <div key={part}><dt className="capitalize text-[var(--cad-muted)]">{part}</dt><dd>{score.toFixed(1)}</dd></div>)}
          </dl>
          {timeline && <>
            <label>Inspect playback at {(position / 1000).toFixed(2)} s
              <input className="block w-full accent-[var(--cad-accent)]" type="range" min="0" step="50" max={timeline.duration}
                value={position} onChange={e => setPosition(e.target.valueAsNumber)} />
            </label>
            {snapshot?.activeLine && <p className="font-editorial text-3xl">{snapshot.activeLine.text}</p>}
            <div className="max-h-72 overflow-auto">
              {timeline.lines.map(line => <details key={line.id} className="border-b border-[var(--cad-border)] py-2 text-sm">
                <summary>{(line.startTime / 1000).toFixed(2)}–{(line.endTime / 1000).toFixed(2)} s · {line.text}{line.background ? " · Background" : ""}</summary>
                <ul className="pl-5">{line.words.map(word => <li key={word.id}>{word.text} · {word.startTime}–{word.endTime} ms{word.isEstimated ? " · Estimated" : word.endEstimated ? " · Estimated end" : ""}</li>)}</ul>
              </details>)}
            </div>
          </>}
        </section>}
        {!!benchmark.length && <section>
          <h2 className="font-editorial text-3xl">{benchmark.length} of {benchmarkTracks.length} benchmark tracks</h2>
          <pre className="max-h-80 overflow-auto text-xs">{JSON.stringify(benchmark, null, 2)}</pre>
        </section>}
      </div>
    </div>
  );
}
