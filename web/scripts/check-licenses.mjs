// Fails if any production dependency (transitively) is GPL/AGPL or has an unknown licence.
// Design §3: no copyleft code in the bundle; LGPL only as separately loaded, allowlisted modules.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, parse } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = fileURLToPath(new URL("..", import.meta.url));
const ALLOWED = new Set(["MIT", "ISC", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0", "0BSD", "MPL-2.0", "CC0-1.0", "Unlicense", "BlueOak-1.0.0", "Python-2.0", "CC-BY-4.0", "Zlib"]);
const LGPL_ALLOWLIST = new Set([]); // e.g. "libheif-js" once used as a separate module
// Build-machine-only packages that never reach the browser bundle. sharp is Next.js's image optimiser,
// disabled here (images.unoptimized + static export), so its LGPL libvips binary is never shipped.
const BUILD_ONLY = /^(sharp|@img\/)/;

function findPkgDir(name, fromDir) {
  for (let dir = fromDir; ; dir = dirname(dir)) {
    const candidate = join(dir, "node_modules", name);
    if (existsSync(join(candidate, "package.json"))) return candidate;
    if (dir === parse(dir).root) return null;
  }
}

function licenceOf(pkg) {
  if (typeof pkg.license === "string") return pkg.license;
  if (pkg.license?.type) return pkg.license.type;
  if (Array.isArray(pkg.licenses)) return pkg.licenses.map((l) => l.type ?? l).join(" OR ");
  return "UNKNOWN";
}

function ok(expr) {
  const e = String(expr).replace(/[()]/g, "").trim();
  if (/ OR /i.test(e)) return e.split(/ OR /i).some(ok);
  if (/ AND /i.test(e)) return e.split(/ AND /i).every(ok);
  return ALLOWED.has(e);
}

const root = JSON.parse(readFileSync(join(WEB, "package.json"), "utf8"));
const seen = new Map(); // dir -> {name, version, licence}
const queue = Object.keys(root.dependencies ?? {}).map((n) => [n, WEB, false]);
while (queue.length) {
  const [name, from, optional] = queue.shift();
  const dir = findPkgDir(name, from);
  if (!dir) {
    if (!optional) console.warn(`warning: ${name} not installed`);
    continue;
  }
  if (seen.has(dir) || BUILD_ONLY.test(name)) continue;
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  seen.set(dir, { name: pkg.name, version: pkg.version, licence: licenceOf(pkg) });
  for (const d of Object.keys(pkg.dependencies ?? {})) queue.push([d, dir, false]);
  for (const d of Object.keys(pkg.optionalDependencies ?? {})) queue.push([d, dir, true]);
}

const bad = [...seen.values()].filter((p) => !(ok(p.licence) || (/LGPL/i.test(p.licence) && LGPL_ALLOWLIST.has(p.name))));
console.log(`Checked ${seen.size} production packages.`);
if (bad.length) {
  console.error("Disallowed or unknown licences:\n  " + bad.map((p) => `${p.name}@${p.version}: ${p.licence}`).join("\n  "));
  process.exit(1);
}
console.log("All licences allowed.");
