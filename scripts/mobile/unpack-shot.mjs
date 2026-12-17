import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { unzipSync } from "fflate";
const manifest = JSON.parse(readFileSync("mobile/shot-client/manifest.json", "utf8"));
const zip = readFileSync("mobile/shot-client/client.zip");
if (createHash("sha256").update(zip).digest("hex") !== manifest.sha256) throw new Error("Shot client checksum mismatch");
const files = unzipSync(zip);
const output = path.resolve("mobile/shot-assets/shot-client");
for (const name of Object.keys(files)) {
  if (name.startsWith("/") || name.split("/").includes("..") || name.includes("\\")) throw new Error("Invalid archive path");
}
rmSync(output, { recursive: true, force: true });
for (const [name, data] of Object.entries(files)) {
  const file = path.join(output, name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, data);
}
