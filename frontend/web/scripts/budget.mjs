// Fails the build when the home page's script goes over budget (gzipped).
// Initial: scripts in the HTML, needed before the page responds.
// Total: every chunk the site can load, including motion and the form rules loaded later.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const INITIAL_KB = 210;
const TOTAL_KB = 300;

const out = fileURLToPath(new URL("../out/", import.meta.url));
const gz = (file) => gzipSync(readFileSync(file), { level: 9 }).length / 1024;

const html = readFileSync(join(out, "index.html"), "utf8");
const initial = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]))];
const initialKb = initial.reduce((sum, src) => sum + gz(join(out, src.replace(/^\//, ""))), 0);

const chunks = join(out, "_next/static/chunks");
const totalKb = readdirSync(chunks, { recursive: true })
  .filter((f) => String(f).endsWith(".js"))
  .reduce((sum, f) => sum + gz(join(chunks, String(f))), 0);

console.log(`script budget: initial ${initialKb.toFixed(1)} of ${INITIAL_KB} KB, total ${totalKb.toFixed(1)} of ${TOTAL_KB} KB (gzipped)`);
if (initialKb > INITIAL_KB || totalKb > TOTAL_KB) {
  console.error("Over the script budget. Remove weight before raising the number.");
  process.exit(1);
}
