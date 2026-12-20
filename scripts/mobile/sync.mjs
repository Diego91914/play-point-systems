import { spawnSync } from "node:child_process";
const target = process.argv[2] ?? process.env.PA_TARGET ?? "disc-golf";
if (!["disc-golf", "social-games"].includes(target)) throw new Error("Unknown target");
const env = { ...process.env, PA_TARGET: target };
for (const [command, args] of [
  ["npm", ["run", "mobile:build"]],
  ["npx", ["cap", "sync"]],
]) {
  const result = spawnSync(command, args, { env, stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
