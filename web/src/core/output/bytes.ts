/** Wraps bytes (e.g. from pdf-lib) in a Blob. Copies into a plain ArrayBuffer-backed array for strict BlobPart typing. */
export function bytesToBlob(bytes: Uint8Array, type: string): Blob {
  return new Blob([new Uint8Array(bytes)], { type });
}
