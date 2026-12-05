import type { PlaybackStatus, TrackMetadata } from "@/types";

/**
 * Abstract music provider interface.
 * Milestone 1 uses the Development Playback Simulator.
 * Milestone 4 will implement Windows GSMTC via Tauri events/commands.
 */
export interface MusicProvider {
  readonly id: string;
  readonly name: string;
  getCurrentTrack(): TrackMetadata | null;
  getStatus(): PlaybackStatus;
  play(): void;
  pause(): void;
  next(): void;
  previous(): void;
  seek(positionMs: number): void;
}
