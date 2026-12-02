// Every tool registers here. Adding a tool = one import + one line. Nothing else changes.
import { registerTool, allTools } from "@/core/registry/registry";
import { mergePdf } from "./pdf/merge/manifest";
import { imagesToPdf } from "./pdf/images-to-pdf/manifest";
import { compressImage } from "./image/compress/manifest";
import { splitPdf } from "./pdf/split/manifest";
import { extractPages } from "./pdf/extract/manifest";
import { rotatePdf } from "./pdf/rotate/manifest";
import { compressPdf } from "./pdf/compress/manifest";
import { organizePdf } from "./pdf/organize/manifest";
import { pdfToImages } from "./pdf/to-images/manifest";
import { convertImage } from "./image/convert/manifest";
import { resizeImage } from "./image/resize/manifest";
import { pdfToWord } from "./convert/pdf-to-word/manifest";
import { wordToPdf } from "./convert/word-to-pdf/manifest";
import { runWorkflow } from "./workflow/manifest";
import { pageNumbers } from "./pdf/page-numbers/manifest";
import { watermarkPdf } from "./pdf/watermark/manifest";
import { protectPdf } from "./pdf/protect/manifest";
import { unlockPdf } from "./pdf/unlock/manifest";
import { editPdf, signPdf } from "./pdf/edit/manifest";
import { fillForm } from "./pdf/fill-form/manifest";
import { ocr } from "./ocr/manifest";
import { compressVideo, convertVideo, trimMedia, extractAudio, convertAudio, changeVolume } from "./media/manifests";

const TOOLS = [mergePdf, compressPdf, organizePdf, splitPdf, extractPages, rotatePdf, editPdf, signPdf, fillForm, pageNumbers, watermarkPdf, protectPdf, unlockPdf, imagesToPdf, pdfToImages, pdfToWord, wordToPdf, ocr, convertImage, compressImage, resizeImage, compressVideo, convertVideo, trimMedia, extractAudio, convertAudio, changeVolume, runWorkflow];

// Guard against double registration when this module is evaluated more than once (HMR, worker + page).
if (allTools(true).length === 0) TOOLS.forEach(registerTool);
