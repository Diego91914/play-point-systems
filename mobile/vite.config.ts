import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const target = process.env.PA_TARGET ?? "disc-golf";
if (!["disc-golf", "social-games"].includes(target)) throw new Error("Unknown PA_TARGET");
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
