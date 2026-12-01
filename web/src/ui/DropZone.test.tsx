import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DropZone } from "./DropZone";
import { filterFiles } from "./fileTypes";

const pdf = (n: string) => new File(["%PDF"], n, { type: "application/pdf" });

describe("DropZone", () => {
  it("rejects unsupported types and accepts PDFs", () => {
    const onFiles = vi.fn(); const onReject = vi.fn();
    render(<DropZone accepts={["application/pdf"]} multiple onFiles={onFiles} onReject={onReject} />);
    fireEvent.drop(screen.getByTestId("dropzone"), { dataTransfer: { files: [new File(["hi"], "notes.txt", { type: "text/plain" }), pdf("a.pdf")] } });
    expect(onFiles).toHaveBeenCalledWith([expect.objectContaining({ name: "a.pdf" })]);
    expect(onReject).toHaveBeenCalledWith([{ name: "notes.txt", reason: "Only PDF files are supported" }]);
  });

  it("does not call onFiles when everything is rejected", () => {
    const onFiles = vi.fn(); const onReject = vi.fn();
    render(<DropZone accepts={["application/pdf"]} multiple onFiles={onFiles} onReject={onReject} />);
    fireEvent.drop(screen.getByTestId("dropzone"), { dataTransfer: { files: [new File(["hi"], "notes.txt", { type: "text/plain" })] } });
    expect(onFiles).not.toHaveBeenCalled();
    expect(onReject).toHaveBeenCalledTimes(1);
  });
});

describe("filterFiles", () => {
  it("single-file tools keep the first file only", () => {
    const r = filterFiles([pdf("a.pdf"), pdf("b.pdf")], ["application/pdf"], false);
    expect(r.accepted.map((f) => f.name)).toEqual(["a.pdf"]);
    expect(r.rejected).toEqual([{ name: "b.pdf", reason: "This tool takes one file" }]);
  });

  it("falls back to the extension when the type is empty", () => {
    const r = filterFiles([new File(["%PDF"], "scan.PDF", { type: "" })], ["application/pdf"], true);
    expect(r.accepted).toHaveLength(1);
  });

  it("matches image wildcards", () => {
    const r = filterFiles([new File(["x"], "a.png", { type: "image/png" })], ["image/*"], true);
    expect(r.accepted).toHaveLength(1);
  });
});
