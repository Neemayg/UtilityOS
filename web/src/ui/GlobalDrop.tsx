"use client";
import { useEffect } from "react";

/** Stops the browser from opening a dropped file (and leaving UtilityOS) when it lands outside a drop zone. */
export function GlobalDrop() {
  useEffect(() => {
    const prevent = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault(); };
    window.addEventListener("dragover", prevent);
    window.addEventListener("drop", prevent);
    return () => { window.removeEventListener("dragover", prevent); window.removeEventListener("drop", prevent); };
  }, []);
  return null;
}
