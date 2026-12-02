/**
 * Visually lossless PDF optimisation (no images touched):
 *  1. drawing instructions: numbers rounded (≥10 → 2 decimals, ≥1 → 3, <1 → 4 significant digits; under 0.01 pt)
 *  2. every Flate stream re-zipped at maximum level when that's smaller
 *  3. identical streams merged (e.g. a slide background repeated on every page)
 *  4. optionally: accessibility tags, XMP metadata and thumbnails removed
 *  5. objects nothing points to are dropped
 */
import { PDFDict, PDFArray, PDFRef, PDFName, PDFRawStream, PDFStream, PDFNumber, type PDFDocument, type PDFObject } from "pdf-lib";
import { unzlibSync, zlibSync } from "fflate";

const N = (s: string) => PDFName.of(s);
const isWs = (c: number) => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0;
const isDelim = (c: number) => c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 123 || c === 125 || c === 47 || c === 37;

function fmt(v: number): string {
  const a = Math.abs(v);
  let s: string;
  if (a >= 10) s = v.toFixed(2);
  else if (a >= 1) s = v.toFixed(3);
  else if (a === 0) return "0";
  else if (a >= 1e-4) { s = v.toPrecision(4); if (s.includes("e")) s = v.toFixed(6); }
  else s = v.toFixed(6);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" || s === "" ? "0" : s;
}

/** Operators whose numbers are transformation matrices: an error there grows across the page, so they are never rounded. */
const KEEP_PRECISE = new Set(["cm", "Tm", "d0", "d1"]);
const isOpChar = (c: number) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 39 || c === 34 || c === 42;

/**
 * Rounds decimal numbers in a content stream, leaving strings, hex strings, comments, inline images
 * and transformation matrices (cm, Tm) untouched.
 */
export function roundContent(d: Uint8Array): Uint8Array {
  const out = new Uint8Array(d.length + 64);
  let o = 0, i = 0;
  const n = d.length;
  // Numbers since the last operator: written rounded, but rewritten precisely if the operator is cm/Tm.
  let pending: { at: number; orig: Uint8Array; rounded: string }[] = [];
  const write = (bytes: Uint8Array) => { out.set(bytes, o); o += bytes.length; };
  const push = (from: number, to: number) => write(d.subarray(from, to));
  const flushOperator = (op: string) => {
    if (pending.length && KEEP_PRECISE.has(op)) {
      // Rebuild from the first pending number with original spellings.
      const start = pending[0]!.at;
      const tail = out.slice(start, o);
      let rebuilt = ""; let t = 0;
      const text = new TextDecoder("latin1").decode(tail);
      for (const p of pending) {
        const rel = p.at - start;
        rebuilt += text.slice(t, rel) + new TextDecoder("latin1").decode(p.orig);
        t = rel + p.rounded.length;
      }
      rebuilt += text.slice(t);
      o = start;
      for (let k = 0; k < rebuilt.length; k++) out[o++] = rebuilt.charCodeAt(k);
    }
    pending = [];
  };
  while (i < n) {
    const c = d[i]!;
    if (c === 40) { // ( literal string )
      let depth = 0, j = i;
      for (; j < n; j++) {
        const ch = d[j]!;
        if (ch === 92) { j++; continue; }
        if (ch === 40) depth++;
        else if (ch === 41 && --depth === 0) { j++; break; }
      }
      push(i, Math.min(j, n)); i = j; continue;
    }
    if (c === 60 && d[i + 1] !== 60) { // <hex>
      let j = i + 1; while (j < n && d[j] !== 62) j++;
      push(i, Math.min(j + 1, n)); i = j + 1; continue;
    }
    if (c === 37) { let j = i; while (j < n && d[j] !== 10 && d[j] !== 13) j++; push(i, j); i = j; continue; }
    if (c === 47) { // /Name — copy as-is (names may contain digits and dots)
      let j = i + 1; while (j < n && !isWs(d[j]!) && !isDelim(d[j]!)) j++;
      push(i, j); i = j; continue;
    }
    if (c === 73 && d[i + 1] === 68 && (i === 0 || isWs(d[i - 1]!)) && (i + 2 >= n || isWs(d[i + 2]!))) { // ID … EI (inline image data)
      let j = i + 3;
      for (; j < n - 1; j++) if (d[j] === 69 && d[j + 1] === 73 && isWs(d[j - 1]!) && (j + 2 >= n || isWs(d[j + 2]!) || isDelim(d[j + 2]!))) break;
      const end = j < n - 1 ? j + 2 : n;
      push(i, end); i = end; pending = []; continue;
    }
    const startOk = i === 0 || isWs(d[i - 1]!) || isDelim(d[i - 1]!);
    if (startOk && (c === 45 || c === 43 || c === 46 || (c >= 48 && c <= 57))) {
      let j = i + (c === 45 || c === 43 ? 1 : 0), dot = false, digits = 0;
      for (; j < n; j++) { const ch = d[j]!; if (ch === 46 && !dot) dot = true; else if (ch >= 48 && ch <= 57) digits++; else break; }
      const endOk = j >= n || isWs(d[j]!) || isDelim(d[j]!);
      if (digits > 0 && endOk) {
        if (dot) {
          const orig = d.slice(i, j);
          const s = fmt(parseFloat(new TextDecoder("latin1").decode(orig)));
          pending.push({ at: o, orig, rounded: s });
          for (let k = 0; k < s.length; k++) out[o++] = s.charCodeAt(k);
        } else push(i, j);
        i = j; continue;
      }
    }
    if (startOk && isOpChar(c)) { // operator
      let j = i; while (j < n && isOpChar(d[j]!)) j++;
      flushOperator(new TextDecoder("latin1").decode(d.subarray(i, j)));
      push(i, j); i = j; continue;
    }
    out[o++] = c; i++;
  }
  return out.slice(0, o);
}

function plainFlate(dict: PDFDict): "flate" | "none" | null {
  if (dict.has(N("DecodeParms"))) return null;
  let f: PDFObject | undefined = dict.get(N("Filter"));
  if (f instanceof PDFArray) f = f.size() === 1 ? f.get(0) : undefined;
  if (f === undefined && !dict.has(N("Filter"))) return "none";
  return f === N("FlateDecode") ? "flate" : null;
}

/** Streams whose bytes are drawing instructions (safe to round). */
function contentStreamRefs(doc: PDFDocument): Set<string> {
  const refs = new Set<string>();
  for (const page of doc.getPages()) {
    const c = page.node.get(N("Contents"));
    if (c instanceof PDFRef) refs.add(c.toString());
    else if (c instanceof PDFArray) c.asArray().forEach((r) => r instanceof PDFRef && refs.add(r.toString()));
  }
  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFStream)) continue;
    const st = obj.dict.get(N("Subtype")), pt = obj.dict.get(N("PatternType"));
    if (st === N("Form") || (pt instanceof PDFNumber && pt.asNumber() === 1)) refs.add(ref.toString());
  }
  return refs;
}

function forEachRef(obj: PDFObject, visit: (r: PDFRef) => void) {
  if (obj instanceof PDFRef) visit(obj);
  else if (obj instanceof PDFArray) obj.asArray().forEach((x) => forEachRef(x, visit));
  else if (obj instanceof PDFDict) for (const [, v] of obj.entries()) forEachRef(v, visit);
  else if (obj instanceof PDFStream) forEachRef(obj.dict, visit);
}

function rewriteRefs(obj: PDFObject, map: Map<string, PDFRef>): void {
  const swap = (v: PDFObject) => (v instanceof PDFRef && map.has(v.toString()) ? map.get(v.toString())! : v);
  if (obj instanceof PDFArray) { for (let i = 0; i < obj.size(); i++) { const v = obj.get(i); const s = swap(v); if (s !== v) obj.set(i, s); else rewriteRefs(v, map); } }
  else if (obj instanceof PDFDict) { for (const [k, v] of obj.entries()) { const s = swap(v); if (s !== v) obj.set(k, s); else rewriteRefs(v, map); } }
  else if (obj instanceof PDFStream) rewriteRefs(obj.dict, map);
}

async function hash(bytes: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-1", bytes as BufferSource));
  let s = ""; for (const b of h) s += b.toString(16).padStart(2, "0"); return s;
}

export interface OptimizeReport { rounded: number; rezipped: number; merged: number; removed: number }

export async function optimizeStructure(doc: PDFDocument, o: { stripTags: boolean }): Promise<OptimizeReport> {
  const ctx = doc.context;
  const report: OptimizeReport = { rounded: 0, rezipped: 0, merged: 0, removed: 0 };
  const content = contentStreamRefs(doc);

  // 1–2. round drawing instructions, re-zip at level 9
  for (const [ref, obj] of [...ctx.enumerateIndirectObjects()]) {
    if (!(obj instanceof PDFRawStream) || obj.dict.get(N("Subtype")) === N("Image")) continue;
    const kind = plainFlate(obj.dict);
    if (!kind) continue;
    let data: Uint8Array;
    try { data = kind === "flate" ? unzlibSync(obj.contents) : obj.contents; } catch { continue; }
    const isContent = content.has(ref.toString());
    if (isContent) { data = roundContent(data); report.rounded++; }
    const zipped = zlibSync(data, { level: 9 });
    if (zipped.length >= obj.contents.length) continue; // keep whatever is smaller
    const dict = obj.dict.clone(ctx);
    dict.set(N("Filter"), N("FlateDecode"));
    ctx.assign(ref, PDFRawStream.of(dict, zipped));
    report.rezipped++;
  }

  // 4. tags, metadata, thumbnails
  if (o.stripTags) {
    const cat = doc.catalog;
    for (const k of ["StructTreeRoot", "MarkInfo", "Metadata", "PieceInfo"]) cat.delete(N(k));
    for (const p of doc.getPages()) for (const k of ["StructParents", "PieceInfo", "Thumb"]) p.node.delete(N(k));
  }

  // 3. merge identical streams
  const seen = new Map<string, PDFRef>(), map = new Map<string, PDFRef>();
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || obj.contents.length < 64) continue;
    const dict = [...obj.dict.entries()].filter(([k]) => k !== N("Length")).map(([k, v]) => `${k}${v}`).sort().join("|");
    const key = (await hash(obj.contents)) + dict;
    const first = seen.get(key);
    if (first) map.set(ref.toString(), first); else seen.set(key, ref);
  }
  if (map.size) {
    for (const [, obj] of ctx.enumerateIndirectObjects()) rewriteRefs(obj, map);
    rewriteRefs(ctx.trailerInfo.Root as PDFObject, map);
    report.merged = map.size;
  }

  // 5. drop what nothing points to
  const reachable = new Set<string>();
  const stack: PDFObject[] = [ctx.trailerInfo.Root, ctx.trailerInfo.Info].filter(Boolean) as PDFObject[];
  while (stack.length) {
    const cur = stack.pop()!;
    forEachRef(cur, (r) => {
      const k = r.toString();
      if (reachable.has(k)) return;
      reachable.add(k);
      const target = ctx.lookup(r);
      if (target) stack.push(target);
    });
  }
  for (const [ref] of [...ctx.enumerateIndirectObjects()]) {
    if (!reachable.has(ref.toString())) { ctx.delete(ref); report.removed++; }
  }
  return report;
}
