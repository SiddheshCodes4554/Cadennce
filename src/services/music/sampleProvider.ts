import type {
  MusicEventCallback,
  MusicProvider,
  PlaybackSnapshot,
  Unsubscribe,
} from "@/services/music/provider";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import type { MusicSession, PlaybackStatus, TrackMetadata } from "@/types";

export class DevelopmentSampleProvider implements MusicProvider {
  readonly id = "dev-simulator";
  readonly name = "Development Simulator";

  private order = SAMPLE_TRACKS.map((_, index) => index);

  move(from: number, to: number) {
    const order = [...this.order];
    if (order[from] !== undefined && order[to] !== undefined) {
      order.splice(to, 0, ...order.splice(from, 1));
      this.order = order;
    }
    return order;
  }

  private trackIndex = 0;
  private status: PlaybackStatus = "playing";
  private positionMs = 1800;
  private listeners = new Set<MusicEventCallback>();

  getCurrentEntry() {
    return SAMPLE_TRACKS[this.trackIndex];
  }

  private buildSnapshot(): PlaybackSnapshot {
    const entry = this.getCurrentEntry();
    return {
      connectionStatus: "connected",
      track: entry.track,
      status: this.status,
      positionMs: this.positionMs,
      durationMs: entry.track.durationMs,
      controls: {
        play: true,
        pause: true,
        next: true,
        previous: true,
        seek: true,
      },
      sessions: [
        {
          appId: "cadennce.simulator",
          displayName: "Dev Simulator",
          status: this.status,
          isActive: true,
        },
      ],
    };
  }

  private emit() {
    const snap = this.buildSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  async getSessions(): Promise<MusicSession[]> {
    return this.buildSnapshot().sessions;
  }

  async getCurrentTrack(): Promise<TrackMetadata | null> {
    return this.getCurrentEntry().track;
  }

  async getPlaybackState(): Promise<PlaybackSnapshot> {
    return this.buildSnapshot();
  }

  async play(): Promise<void> {
    this.status = "playing";
    this.emit();
  }

  async pause(): Promise<void> {
    this.status = "paused";
    this.emit();
  }

  async next(): Promise<void> {
    this.trackIndex = this.order[(this.order.indexOf(this.trackIndex) + 1) % this.order.length];
    this.positionMs = 0;
    this.status = "playing";
    this.emit();
  }

  async previous(): Promise<void> {
    this.trackIndex =
      this.order[(this.order.indexOf(this.trackIndex) - 1 + this.order.length) % this.order.length];
    this.positionMs = 0;
    this.status = "playing";
    this.emit();
  }

  async seek(positionMs: number): Promise<void> {
    const dur = this.getCurrentEntry().track.durationMs;
    this.positionMs = Math.max(0, Math.min(positionMs, dur));
    this.emit();
  }

  selectTrack(index: number): void {
    this.trackIndex = Math.max(0, Math.min(index, SAMPLE_TRACKS.length - 1));
    this.positionMs = 0;
    this.status = "playing";
    this.emit();
  }

  subscribe(callback: MusicEventCallback): Unsubscribe {
    this.listeners.add(callback);
    callback(this.buildSnapshot());
    return () => {
      this.listeners.delete(callback);
    };
  }
}
