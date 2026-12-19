import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const [zipPath, commit] = process.argv.slice(2);
if (!zipPath || !/^[0-9a-f]{40}$/.test(commit ?? "")) {
  throw new Error("Usage: node scripts/mobile/import-shot-client.mjs /path/client.zip <source-commit-sha>");
}
const zip = readFileSync(zipPath);
const manifest = {
  format: 1, sourceRepository: "Diego91914/shot-caddy-web", sourceCommit: commit,
  sha256: createHash("sha256").update(zip).digest("hex"),
};
writeFileSync("mobile/shot-client/client.zip", zip);
writeFileSync("mobile/shot-client/manifest.json", JSON.stringify(manifest, null, 2) + "\n");
