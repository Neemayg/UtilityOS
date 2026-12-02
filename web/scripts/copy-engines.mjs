// Copies self-hosted engine assets (pdf.js worker, fonts, cmaps, wasm decoders) into public/engines/.
// Nothing is ever loaded from a CDN (CSP connect-src 'self').
import { cp, mkdir, rm, readFile, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const pdfjs = dirname(require.resolve("pdfjs-dist/package.json"));
const dest = new URL("../public/engines/pdfjs/", import.meta.url).pathname;
await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });
await cp(join(pdfjs, "build/pdf.worker.min.mjs"), join(dest, "pdf.worker.min.mjs"));
for (const dir of ["cmaps", "standard_fonts", "iccs"]) await cp(join(pdfjs, dir), join(dest, dir), { recursive: true });
await mkdir(join(dest, "wasm"));
for (const f of ["jbig2.wasm", "openjpeg.wasm", "qcms_bg.wasm", "jbig2_nowasm_fallback.js", "openjpeg_nowasm_fallback.js", "LICENSE_JBIG2", "LICENSE_OPENJPEG", "LICENSE_PDFJS_JBIG2", "LICENSE_PDFJS_OPENJPEG", "LICENSE_PDFJS_QCMS", "LICENSE_QCMS"]) {
  await cp(join(pdfjs, "wasm", f), join(dest, "wasm", f)).catch(() => {});
}
// qpdf (passwords)
const qdir = new URL("../public/engines/qpdf/", import.meta.url).pathname;
await rm(qdir, { recursive: true, force: true });
await mkdir(qdir, { recursive: true });
await cp(join(dirname(require.resolve("@neslinesli93/qpdf-wasm/package.json")), "dist/qpdf.wasm"), join(qdir, "qpdf.wasm"));
// tesseract (text recognition): worker, LSTM-only cores (plain, SIMD, relaxed SIMD) and the English model.
// The model is stored uncompressed so a CDN's automatic Content-Encoding can't cause a double-gunzip.
const tdir = new URL("../public/engines/tesseract/", import.meta.url).pathname;
await rm(tdir, { recursive: true, force: true });
await mkdir(join(tdir, "lang"), { recursive: true });
await cp(join(dirname(require.resolve("tesseract.js/package.json")), "dist/worker.min.js"), join(tdir, "worker.min.js"));
const core = dirname(require.resolve("tesseract.js-core/package.json"));
for (const f of ["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"]) await cp(join(core, f), join(tdir, f));
const eng = join(dirname(require.resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int/eng.traineddata.gz");
await writeFile(join(tdir, "lang/eng.traineddata"), gunzipSync(await readFile(eng)));
console.log("engines: pdf.js, qpdf and tesseract assets copied to public/engines");
