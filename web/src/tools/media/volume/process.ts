import { ToolError, type ToolProcessor, type OutputFile } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { convertMedia, measurePeak, gainProcessor, sameContainer, MIME } from "../_shared/engine";

export interface VolumeOptions { mode: "normalize" | "change"; db: number }
export const DEFAULTS: VolumeOptions = { mode: "normalize", db: 6 };
const TARGET_PEAK = 10 ** (-1 / 20); // −1 dBFS: as loud as possible without clipping

export const processor: ToolProcessor<VolumeOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a file.");
    if (o.mode === "change" && !(o.db >= -30 && o.db <= 30)) throw new ToolError("Choose a change between −30 and +30 dB.");
    const out: OutputFile[] = [];
    for (const [i, f] of files.entries()) {
      const base = i / files.length, span = 1 / files.length;
      let gain = 10 ** (o.db / 20);
      let note: string | undefined;
      if (o.mode === "normalize") {
        const peak = await measurePeak(f, ctx, [base, span * 0.3]);
        if (peak < 1e-4) throw new ToolError(`“${f.name}” is silent.`, f.name);
        gain = Math.min(20, TARGET_PEAK / peak);
        note = Math.abs(20 * Math.log10(gain)) < 0.5 ? "Already at full volume — barely changed." : `Volume ${gain >= 1 ? "raised" : "lowered"} by ${Math.abs(20 * Math.log10(gain)).toFixed(1)} dB.`;
      }
      const container = sameContainer(f);
      const data = await convertMedia(f, { container, audio: { process: gainProcessor(gain) } }, ctx, o.mode === "normalize" ? [base + span * 0.3, span * 0.7] : [base, span]);
      out.push({ name: outputName(f.name, o.mode === "normalize" ? "normalized" : "volume", container), type: MIME[container], data, ...(note ? { note } : {}) });
    }
    ctx.progress(1);
    return out;
  },
};
