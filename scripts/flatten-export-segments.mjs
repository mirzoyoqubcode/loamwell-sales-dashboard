// Post-build fix for static exports built on Windows.
//
// The client router prefetches route segments from flat files such as
//   out/orders/__next.!KGFwcCk.orders.__PAGE__.txt
// but `next build` on Windows joins the segment path with backslashes, so the
// files land in nested folders (out/orders/__next.!KGFwcCk/orders/__PAGE__.txt)
// and every prefetch returns 404. This script moves them to the flat names the
// client asks for. On macOS and Linux there is nothing to move and it exits quietly.
import { existsSync } from "node:fs";
import { readdir, rename, rm, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const OUT = join(process.cwd(), "out");

async function filesUnder(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...(await filesUnder(full)));
    else result.push(full);
  }
  return result;
}

async function walk(dir, moved) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "_next") continue;
    const full = join(dir, entry.name);
    if (entry.name.startsWith("__next.")) {
      for (const file of await filesUnder(full)) {
        const flat = `${entry.name}.${relative(full, file).split(sep).join(".")}`;
        await rename(file, join(dir, flat));
        moved.push(relative(OUT, join(dir, flat)));
      }
      await rm(full, { recursive: true, force: true });
    } else {
      await walk(full, moved);
    }
  }
}

if (existsSync(OUT) && (await stat(OUT)).isDirectory()) {
  const moved = [];
  await walk(OUT, moved);
  if (moved.length > 0) console.log(`Flattened ${moved.length} prefetch segment files in out/.`);
}
