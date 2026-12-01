// @vitest-environment node
import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { runQpdf, isEncrypted, qpdfFailed } from "./_shared/qpdf";
import { makePdf } from "@/test/pdfFixtures";

const wasm = join(dirname(createRequire(import.meta.url).resolve("@neslinesli93/qpdf-wasm/package.json")), "dist/qpdf.wasm");

describe("qpdf", () => {
  it("encrypts, rejects a wrong password, decrypts", async () => {
    const pdf = new Uint8Array(await makePdf("A", 2));
    const enc = await runQpdf(pdf, (i, o) => ["--encrypt", "pw12", "owner", "256", "--", i, o], wasm);
    expect(enc.out).toBeDefined();
    const bad = await runQpdf(enc.out!, (i, o) => ["--password=nope", "--decrypt", i, o], wasm);
    expect(bad.out).toBeUndefined();
    expect(isEncrypted(enc.out!)).toBe(true);
    expect(isEncrypted(pdf)).toBe(false);
    expect(() => qpdfFailed(enc.out!, "x.pdf", "nope")).toThrow("The password for “x.pdf” isn't correct.");
    expect(() => qpdfFailed(enc.out!, "x.pdf", "")).toThrow("needs its password");
    expect(() => qpdfFailed(new Uint8Array([1, 2, 3]), "x.pdf", "")).toThrow("may be damaged");
    const ok = await runQpdf(enc.out!, (i, o) => ["--password=pw12", "--decrypt", i, o], wasm);
    expect(ok.out).toBeDefined();
  });
});
