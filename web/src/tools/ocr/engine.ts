/** tesseract.js, fully self-hosted under /engines/tesseract. Runs inside the job worker (it starts its own worker). */
import { createWorker, OEM, type Worker as TWorker } from "tesseract.js";

export async function startOcr(onProgress: (p: number) => void): Promise<TWorker> {
  const base = `${self.location.origin}/engines/tesseract`;
  return createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: `${base}/worker.min.js`,
    corePath: base, // picks the relaxed-SIMD / SIMD / plain LSTM build the browser supports
    langPath: `${base}/lang`,
    gzip: false,
    cacheMethod: "none", // the service worker already caches /engines/
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => { if (m.status === "recognizing text") onProgress(m.progress); },
  });
}
