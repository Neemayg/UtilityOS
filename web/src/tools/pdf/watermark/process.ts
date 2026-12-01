import { StandardFonts, rgb, degrees } from "pdf-lib";
import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { loadPdf } from "../_shared/loadPdf";
import { assertWinAnsi, COLORS } from "../_shared/text";
import type { WatermarkOptions } from "./options";

export const processor: ToolProcessor<WatermarkOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a PDF.");
    const text = o.text.trim();
    if (!text) throw new ToolError("Enter the watermark text.");
    if (text.length > 80) throw new ToolError("Keep the watermark under 80 characters.");
    assertWinAnsi(text, "The watermark");
    const out = [];
    for (const [fi, file] of files.entries()) {
      const doc = await loadPdf(file);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const color = rgb(...COLORS[o.color]!);
      const pages = doc.getPages();
      pages.forEach((page, i) => {
        if (i % 20 === 0) ctx.progress((fi + i / pages.length) / files.length, `${file.name}: page ${i + 1}`);
        const { width, height } = page.getSize();
        const size = Math.min(o.size, (Math.min(width, height) * 1.2) / Math.max(1, text.length * 0.6));
        const tw = font.widthOfTextAtSize(text, size);
        const rad = (o.angle * Math.PI) / 180;
        const pageRot = page.getRotation().angle;
        const draw = (cx: number, cy: number) => {
          // Start point so the text's centre lands on (cx, cy) after rotating by `angle`.
          const x = cx - (Math.cos(rad) * tw) / 2 + (Math.sin(rad) * size) / 3;
          const y = cy - (Math.sin(rad) * tw) / 2 - (Math.cos(rad) * size) / 3;
          page.drawText(text, { x, y, size, font, color, opacity: o.opacity, rotate: degrees(o.angle + pageRot) });
        };
        if (o.layout === "center") draw(width / 2, height / 2);
        else {
          const stepX = tw * 0.9 + 80, stepY = size * 4;
          for (let y = -height; y < height * 2; y += stepY) for (let x = -width; x < width * 2; x += stepX) draw(x, y);
        }
      });
      out.push({ name: outputName(file.name, "watermarked"), type: "application/pdf", data: bytesToBlob(await doc.save(), "application/pdf") });
    }
    ctx.progress(1);
    return out;
  },
};
