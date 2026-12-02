/**
 * Evens out lighting before OCR. Phone photos of paper have shadows and a grey, uneven background;
 * tesseract's single global threshold then loses whole regions. We estimate the paper brightness
 * per block (a smoothed local maximum), divide each pixel by it, and return a clean greyscale image.
 */
export function flattenLighting(img: ImageData, block = 48): ImageData {
  const { width: w, height: h, data } = img;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < gray.length; i++, j += 4) gray[i] = (data[j]! * 299 + data[j + 1]! * 587 + data[j + 2]! * 114) / 1000;

  // Paper brightness per block: a high percentile, robust to text and specks.
  const bw = Math.ceil(w / block), bh = Math.ceil(h / block);
  const bg = new Float32Array(bw * bh);
  const hist = new Uint32Array(256);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    hist.fill(0);
    let n = 0;
    for (let y = by * block; y < Math.min(h, (by + 1) * block); y += 2) for (let x = bx * block; x < Math.min(w, (bx + 1) * block); x += 2) { hist[gray[y * w + x]!]!++; n++; }
    let acc = 0, v = 255;
    for (; v > 0; v--) { acc += hist[v]!; if (acc >= n * 0.1) break; } // 90th percentile
    bg[by * bw + bx] = v;
  }
  // Smooth (3×3 max then 3×3 mean) so text-dense blocks borrow paper brightness from neighbours.
  const smooth = (src: Float32Array, op: "max" | "mean") => {
    const dst = new Float32Array(src.length);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      let m = op === "max" ? 0 : 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy < 0 || yy >= bh || xx < 0 || xx >= bw) continue;
        const s = src[yy * bw + xx]!;
        if (op === "max") m = Math.max(m, s); else { m += s; c++; }
      }
      dst[y * bw + x] = op === "max" ? m : m / c;
    }
    return dst;
  };
  const bgs = smooth(smooth(bg, "max"), "mean");

  const out = new ImageData(w, h);
  const o = out.data;
  for (let y = 0; y < h; y++) {
    const fy = Math.min(bh - 1.001, Math.max(0, y / block - 0.5)), y0 = Math.floor(fy), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(bw - 1.001, Math.max(0, x / block - 0.5)), x0 = Math.floor(fx), tx = fx - x0;
      const i00 = y0 * bw + x0, y1 = Math.min(bh - 1, y0 + 1), x1 = Math.min(bw - 1, x0 + 1);
      const b = (bgs[i00]! * (1 - tx) + bgs[y0 * bw + x1]! * tx) * (1 - ty) + (bgs[y1 * bw + x0]! * (1 - tx) + bgs[y1 * bw + x1]! * tx) * ty;
      let v = (gray[y * w + x]! / Math.max(40, b)) * 255;
      v = v >= 235 ? 255 : v * 1.05; // clean paper to white, keep ink contrast
      const k = (y * w + x) * 4;
      o[k] = o[k + 1] = o[k + 2] = v; o[k + 3] = 255;
    }
  }
  return out;
}
