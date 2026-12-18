import "server-only";

export function shotPreviewOrigin(): string | undefined {
  const origin = process.env.SHOT_CADDY_PREVIEW_ORIGIN;
  return process.env.VERCEL_ENV === "preview" && origin &&
    origin.toLowerCase() !== "https://shot-caddy-web.vercel.app" &&
    /^https:\/\/shot-caddy(?:-web)?-[a-z0-9-]+\.vercel\.app$/i.test(origin)
    ? origin : undefined;
}

/** Only attach the target project's credential to its configured Preview origin. */
export function shotServerHeaders(input?: HeadersInit, origin = shotPreviewOrigin()): Headers {
  const headers = new Headers(input);
  headers.delete("x-vercel-protection-bypass");
  const preview = shotPreviewOrigin();
  const secret = process.env.SHOT_CADDY_PREVIEW_BYPASS_SECRET;
  if (preview && origin === preview && secret && secret.length >= 32) {
    headers.set("x-vercel-protection-bypass", secret);
  }
  return headers;
}
