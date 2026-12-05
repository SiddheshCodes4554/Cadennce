import type {
  ConnectionStatus,
  MusicSession,
  PlaybackStatus,
  SupportedControls,
  TrackMetadata,
} from "@/types";

export interface PlaybackSnapshot {
  connectionStatus: ConnectionStatus;
  connectionReason?: string;
  track: TrackMetadata | null;
  status: PlaybackStatus;
  positionMs: number;
  durationMs: number;
  controls: SupportedControls;
  sessions: MusicSession[];
}

export type MusicEventCallback = (snapshot: PlaybackSnapshot) => void;
export type Unsubscribe = () => void;

export interface MusicProvider {
  readonly id: string;
  readonly name: string;
  getSessions(): Promise<MusicSession[]>;
  getCurrentTrack(): Promise<TrackMetadata | null>;
  getPlaybackState(): Promise<PlaybackSnapshot>;
  play(): Promise<void>;
  pause(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  setPreferredApp?(appId: string | null): Promise<void>;
  subscribe(callback: MusicEventCallback): Unsubscribe;
}
