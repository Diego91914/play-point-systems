import sharp from "sharp";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

for (const target of ["disc-golf", "social-games"]) {
  const root = `mobile/native/${target}`;
  const svg = await readFile(`mobile/assets/${target}.svg`);
  const icon = await sharp(svg).resize(1024).removeAlpha().png().toBuffer();
  await writeFile(`${root}/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`, icon);
  const splash = await sharp({ create: { width: 2732, height: 2732, channels: 3, background: "#05070b" } })
    .composite([{ input: await sharp(svg).resize(640).png().toBuffer(), gravity: "centre" }]).png().toBuffer();
  const splashDir = `${root}/ios/App/App/Assets.xcassets/Splash.imageset`;
  for (const name of await readdir(splashDir)) if (name.endsWith(".png")) await writeFile(path.join(splashDir, name), splash);
  const res = `${root}/android/app/src/main/res`;
  for (const dir of await readdir(res)) {
    if (/^mipmap-(mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi)$/.test(dir)) {
      const size = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }[dir.slice(7)];
      const small = await sharp(svg).resize(size, size).png().toBuffer();
      for (const name of ["ic_launcher.png", "ic_launcher_round.png"]) await writeFile(path.join(res, dir, name), small);
      const fg = await sharp(svg).resize(Math.round(size * 1.5)).png().toBuffer();
      await writeFile(path.join(res, dir, "ic_launcher_foreground.png"), fg);
    }
    if (dir.startsWith("drawable")) {
      for (const name of await readdir(path.join(res, dir))) if (name === "splash.png") {
        await writeFile(path.join(res, dir, name), await sharp(splash).resize(512).png().toBuffer());
      }
    }
  }
  await writeFile(`${res}/drawable/ic_launcher_background.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="#05070b"/></shape>\n');
  await writeFile(`${res}/values/ic_launcher_background.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">#05070b</color></resources>\n');
}
