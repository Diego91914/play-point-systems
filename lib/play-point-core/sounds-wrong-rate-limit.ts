import "server-only";
import { createHash } from "node:crypto";

const windows = new Map<string, { expires: number; count: number }>();
const windowMs = 10_000;
const limit = 16;
const capacity = 4096;

// Bound bursts per warm server instance. The persisted phase, clue and vote
// checks separately enforce one accepted submission or vote across instances.
export function acceptInputRequest(token: string, address: string, now = Date.now()) {
  const key = createHash("sha256").update(address).update("\0").update(token).digest("hex");
  const current = windows.get(key);
  if (current && current.expires > now) {
    if (current.count >= limit) return false;
    current.count++;
    return true;
  }
  if (windows.size >= capacity) {
    for (const [oldKey, window] of windows) if (window.expires <= now) windows.delete(oldKey);
    if (windows.size >= capacity) return false;
  }
  windows.set(key, { expires: now + windowMs, count: 1 });
  return true;
}
