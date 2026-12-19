import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const root = path.dirname(fileURLToPath(import.meta.url));
const target = process.env.PA_TARGET ?? "disc-golf";
if (!["disc-golf", "social-games"].includes(target)) throw new Error("Unknown PA_TARGET");
const channel = process.env.PA_RELEASE_CHANNEL ?? "production";
if (!["development", "beta", "production"].includes(channel)) throw new Error("Unknown release channel");
const nativeRoot = path.join(root, "native", target);
const androidVersion = /versionName\s+"([^"]+)"/.exec(readFileSync(path.join(nativeRoot, "android/app/build.gradle"), "utf8"))?.[1];
const iosVersion = /MARKETING_VERSION = ([\d.]+);/.exec(readFileSync(path.join(nativeRoot, "ios/App/App.xcodeproj/project.pbxproj"), "utf8"))?.[1];
const normalize = (v: string) => v.split(".").concat(["0", "0"]).slice(0, 3).map(Number).join(".");
if (!androidVersion || !iosVersion || normalize(androidVersion) !== normalize(iosVersion) ||
    (process.env.PA_APP_VERSION && normalize(process.env.PA_APP_VERSION) !== normalize(iosVersion)))
  throw new Error("Mobile release version must match both native projects");
const version = normalize(iosVersion);
export default defineConfig({
  root,
  publicDir: target === "disc-golf" ? path.join(root, "shot-assets") : false,
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(root, "..") },
      { find: "next/link", replacement: path.join(root, "shims/link.tsx") },
    ],
    dedupe: ["react", "react-dom"],
  },
  define: {
    __PA_TARGET__: JSON.stringify(target),
    __PA_RELEASE_CHANNEL__: JSON.stringify(channel),
    __PA_APP_VERSION__: JSON.stringify(version),
    __PA_API_ORIGIN__: JSON.stringify(process.env.PA_API_ORIGIN ?? "https://playamplified.com"),
    "process.env.NEXT_PUBLIC_SUPABASE_URL": JSON.stringify(process.env.NEXT_PUBLIC_SUPABASE_URL) ?? "undefined",
    "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ?? "undefined",
  },
  build: { outDir: "dist", emptyOutDir: true },
  server: {
    host: "127.0.0.1",
    proxy: { "/api": { target: process.env.PA_API_ORIGIN ?? "https://playamplified.com", changeOrigin: true } },
  },
});
