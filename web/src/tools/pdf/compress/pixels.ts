import { unzlibSync } from "fflate";

/** Reverses PNG row filters (PDF /Predictor >= 10). Returns unfiltered pixel bytes. */
export function pngUnfilter(data: Uint8Array, columns: number, colors: number, bpc: number): Uint8Array {
  const bpp = Math.max(1, Math.ceil((colors * bpc) / 8));
  const rowLen = Math.ceil((columns * colors * bpc) / 8);
  const rows = Math.floor(data.length / (rowLen + 1));
  const out = new Uint8Array(rows * rowLen);
  for (let r = 0; r < rows; r++) {
    const type = data[r * (rowLen + 1)]!;
    const src = r * (rowLen + 1) + 1;
    const dst = r * rowLen;
    const prev = dst - rowLen;
    for (let i = 0; i < rowLen; i++) {
      const x = data[src + i]!;
      const a = i >= bpp ? out[dst + i - bpp]! : 0;
      const b = r > 0 ? out[prev + i]! : 0;
      const c = r > 0 && i >= bpp ? out[prev + i - bpp]! : 0;
      let v: number;
      switch (type) {
        case 0: v = x; break;
        case 1: v = x + a; break;
        case 2: v = x + b; break;
        case 3: v = x + ((a + b) >> 1); break;
        case 4: { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); break; }
        default: throw new Error(`Unknown PNG filter ${type}`);
      }
      out[dst + i] = v & 0xff;
    }
  }
  return out;
}

/** Inflates a FlateDecode image (8 bits per component) into RGBA pixels. */
export function flateToRgba(stream: Uint8Array, width: number, height: number, colors: 1 | 3 | 4, predictor: number, columns: number): Uint8ClampedArray<ArrayBuffer> {
  let px: Uint8Array = unzlibSync(stream);
  if (predictor >= 10) px = pngUnfilter(px, columns || width, colors, 8);
  const n = width * height;
  if (px.length < n * colors) throw new Error("Image data is shorter than its size");
  const rgba = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const s = i * colors, d = i * 4;
    if (colors === 1) { rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s]!; }
    else if (colors === 3) { rgba[d] = px[s]!; rgba[d + 1] = px[s + 1]!; rgba[d + 2] = px[s + 2]!; }
    else { const k = 255 - px[s + 3]!; rgba[d] = ((255 - px[s]!) * k) / 255; rgba[d + 1] = ((255 - px[s + 1]!) * k) / 255; rgba[d + 2] = ((255 - px[s + 2]!) * k) / 255; }
    rgba[d + 3] = 255;
  }
  return rgba;
}
