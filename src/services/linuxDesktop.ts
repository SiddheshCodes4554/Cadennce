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

export function linuxRequest<T>(command: "snapshot" | "control" | "volume" | "fullscreen" | "translate" | "check_update" | "install_update",
  args: Record<string, unknown> = {}): Promise<T> {
  if (!channel) return Promise.reject(new Error("Linux desktop unavailable"));
  return new Promise((resolve, reject) => {
    const id = ++serial;
    const timeout = setTimeout(() => host?.cadennceReply?.(id, null, "Request timed out"), command === "install_update" ? 300000 : command === "check_update" ? 30000 : 15000);
    pending.set(id, (result, error) => {
      clearTimeout(timeout);
      pending.delete(id);
      if (error) reject(new Error(error));
      else resolve(result as T);
    });
    channel.postMessage(JSON.stringify([id, command, args]));
  });
}
