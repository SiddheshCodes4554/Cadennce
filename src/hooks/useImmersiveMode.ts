import { useCallback, useEffect, useRef, useState } from "react";
import {
  enterNativeFullscreen,
  exitNativeFullscreen,
} from "@/services/immersive/immersiveService";

export type ImmersiveKeyAction =
  | "exit"
  | "toggle-play"
  | "seek-backward"
  | "seek-forward"
  | "next-style"
  | "next-composition";

export function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

/**
 * Pure keyboard shortcut resolver for Immersive Mode (exported for unit testing).
 * Does not intercept ArrowUp/ArrowDown when volume is unsupported.
 */
export function resolveImmersiveKeyAction(e: {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  target?: EventTarget | null;
}): ImmersiveKeyAction | null {
  if (isEditableElement(e.target ?? null)) return null;
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.key === " " && e.target && e.target instanceof HTMLElement && e.target.closest("button, a[href]")) return null;

  switch (e.key) {
    case "Escape":
      return "exit";
    case " ":
      return "toggle-play";
    case "ArrowLeft":
      return "seek-backward";
    case "ArrowRight":
      return "seek-forward";
    case "s":
    case "S":
      return "next-style";
    case "c":
    case "C":
      return "next-composition";
    default:
      return null;
  }
}

export interface UseImmersiveModeOptions {
  inactivityMs?: number;
  onExit: () => void;
  onTogglePlay: () => void;
  onSeekBy: (deltaMs: number) => void;
  onNextStyle: () => void;
  onNextComposition: () => void;
}

export function useImmersiveMode({
  inactivityMs = 3500,
  onExit,
  onTogglePlay,
  onSeekBy,
  onNextStyle,
  onNextComposition,
}: UseImmersiveModeOptions) {
  const [controlsVisible, setControlsVisible] = useState(true);
  const isInteractingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleHide = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (!isInteractingRef.current) {
        setControlsVisible(false);
      }
    }, inactivityMs);
  }, [inactivityMs]);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  const onInteractStart = useCallback(() => {
    isInteractingRef.current = true;
    setControlsVisible(true);
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const onInteractEnd = useCallback(() => {
    isInteractingRef.current = false;
    scheduleHide();
  }, [scheduleHide]);

  // Enter native fullscreen on mount, always restore on unmount
  useEffect(() => {
    void enterNativeFullscreen();
    scheduleHide();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      void exitNativeFullscreen();
    };
  }, [scheduleHide]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const action = resolveImmersiveKeyAction(e);
      if (!action) return;

      e.preventDefault();
      revealControls();

      switch (action) {
        case "exit":
          onExit();
          break;
        case "toggle-play":
          onTogglePlay();
          break;
        case "seek-backward":
          onSeekBy(-5000);
          break;
        case "seek-forward":
          onSeekBy(5000);
          break;
        case "next-style":
          onNextStyle();
          break;
        case "next-composition":
          onNextComposition();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onExit, onTogglePlay, onSeekBy, onNextStyle, onNextComposition, revealControls]);

  return {
    controlsVisible,
    revealControls,
    onInteractStart,
    onInteractEnd,
  };
}
