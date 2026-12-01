import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { runQpdf, qpdfFailed } from "../_shared/qpdf";

export interface ProtectOptions { password: string; confirm: string; allowPrinting: boolean; allowCopying: boolean }
export const DEFAULTS: ProtectOptions = { password: "", confirm: "", allowPrinting: true, allowCopying: false };

export function validate(o: ProtectOptions): string | null {
  if (o.password.length < 4) return "Use a password of at least 4 characters.";
  if (o.password !== o.confirm) return "The two passwords don't match.";
  return null;
}

export const processor: ToolProcessor<ProtectOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a PDF.");
    const problem = validate(o);
    if (problem) throw new ToolError(problem);
    const owner = crypto.getRandomValues(new Uint32Array(4)).join("-"); // separate owner password: permissions stay enforced
    const out = [];
    for (const [i, file] of files.entries()) {
      ctx.progress(i / files.length, `Encrypting ${file.name}`);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const r = await runQpdf(bytes, (inp, outp) => [
        "--encrypt", o.password, owner, "256",
        `--print=${o.allowPrinting ? "full" : "none"}`, `--extract=${o.allowCopying ? "y" : "n"}`, "--",
        inp, outp,
      ]);
      if (!r.out) qpdfFailed(bytes, file.name, "");
      out.push({ name: outputName(file.name, "protected"), type: "application/pdf", data: bytesToBlob(r.out!, "application/pdf"), note: "AES-256 encrypted. Keep the password safe — it can't be recovered." });
    }
    ctx.progress(1);
    return out;
  },
};
