type Host = Window & {
  webkit?: { messageHandlers?: { cadennce?: { postMessage: (data: string) => void } } };
  cadennceReply?: (key: number, result: unknown, error: string | null) => void;
};

const host = typeof window === "undefined" ? undefined : window as Host;
const channel = host?.webkit?.messageHandlers?.cadennce;
export const isLinuxDesktop = Boolean(channel);
let serial = 0;
const pending = new Map<number, (result: unknown, error: string | null) => void>();

if (host && channel) {
  host.cadennceReply = (key, result, error) => pending.get(key)?.(result, error);
}

export function linuxRequest<T>(command: "snapshot" | "control" | "volume" | "fullscreen" | "translate" | "check_update" | "install_update" | "lyrics",
  args: Record<string, unknown> = {}, signal?: AbortSignal): Promise<T> {
  if (!channel) return Promise.reject(new Error("Linux desktop unavailable"));
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const id = ++serial;
    const abort = () => host?.cadennceReply?.(id, null, "Request cancelled");
    signal?.addEventListener("abort", abort, { once: true });
    const timeout = setTimeout(() => host?.cadennceReply?.(id, null, "Request timed out"), command === "install_update" ? 300000 : command === "check_update" ? 30000 : 15000);
    pending.set(id, (result, error) => {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
      pending.delete(id);
      if (signal?.aborted) reject(signal.reason);
      else if (error) reject(new Error(error));
      else resolve(result as T);
    });
    channel.postMessage(JSON.stringify([id, command, args]));
  });
}
