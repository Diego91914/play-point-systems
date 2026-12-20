import "server-only";
import { createHmac } from "node:crypto";

// Separate from account signing keys. Shared only with the Shot Caddy server.
export function signShotRelease(method: string, path: string, scope: string): string {
  const secret = process.env.PA_SHOT_RELEASE_GATEWAY_SECRET;
  if (!secret || secret.length < 32) throw new Error("Shot release gateway is not configured.");
  const payload = Buffer.from(JSON.stringify({ method, path, scope, exp: Math.floor(Date.now() / 1000) + 30 })).toString("base64url");
  return payload + "." + createHmac("sha256", secret).update(payload).digest("base64url");
}
