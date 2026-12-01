import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { runQpdf, qpdfFailed } from "../_shared/qpdf";

export interface UnlockOptions { password: string }
export const DEFAULTS: UnlockOptions = { password: "" };

export const processor: ToolProcessor<UnlockOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a PDF.");
    const out = [];
    for (const [i, file] of files.entries()) {
      ctx.progress(i / files.length, `Unlocking ${file.name}`);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const r = await runQpdf(bytes, (inp, outp) => [`--password=${o.password}`, "--decrypt", inp, outp]);
      if (!r.out) qpdfFailed(bytes, file.name, o.password);
      out.push({ name: outputName(file.name, "unlocked"), type: "application/pdf", data: bytesToBlob(r.out!, "application/pdf") });
    }
    ctx.progress(1);
    return out;
  },
};
