import { Document, Packer, Paragraph, TextRun, HeadingLevel, ImageRun, PageBreak, LevelFormat, AlignmentType } from "docx";
import type { Block } from "./layout";

export type PageContent = { kind: "text"; blocks: Block[] } | { kind: "image"; jpeg: Uint8Array; width: number; height: number };

const HEADINGS = { h1: HeadingLevel.HEADING_1, h2: HeadingLevel.HEADING_2 } as const;
/** Printable width of a Letter/A4 page with 1-inch margins, in px at 96 DPI. */
const CONTENT_PX = 624;

export async function buildDocx(pages: PageContent[], pageSizePt: { width: number; height: number }): Promise<Blob> {
  const children: Paragraph[] = [];
  pages.forEach((page, i) => {
    if (i > 0) children.push(new Paragraph({ children: [new PageBreak()] }));
    if (page.kind === "image") {
      const scale = Math.min(1, CONTENT_PX / page.width);
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: "jpg", data: page.jpeg, transformation: { width: Math.round(page.width * scale), height: Math.round(page.height * scale) } })] }));
      return;
    }
    for (const b of page.blocks) {
      if (b.kind === "h1" || b.kind === "h2") children.push(new Paragraph({ heading: HEADINGS[b.kind], children: [new TextRun(b.text)] }));
      else if (b.kind === "bullet") children.push(new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: [new TextRun(b.text)] }));
      else children.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun(b.text)] }));
    }
  });
  const doc = new Document({
    creator: "UtilityOS",
    numbering: { config: [{ reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
    styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
    sections: [{ properties: { page: { size: { width: Math.round(pageSizePt.width * 20), height: Math.round(pageSizePt.height * 20) } } }, children }],
  });
  return Packer.toBlob(doc);
}
