/** qpdf (WebAssembly) for encryption/decryption. Runs in the job worker; wasm is self-hosted. */
import { ToolError } from "@/core/registry/types";

type QpdfModule = { FS: { writeFile(p: string, d: Uint8Array): void; readFile(p: string): Uint8Array; unlink(p: string): void }; callMain(args: string[]): number };

export async function runQpdf(input: Uint8Array, args: (inPath: string, outPath: string) => string[], wasmPath = `${self.location?.origin}/engines/qpdf/qpdf.wasm`): Promise<{ code: number; out?: Uint8Array; stderr: string }> {
  const createModule = (await import("@neslinesli93/qpdf-wasm")).default as unknown as (o: object) => Promise<QpdfModule>;
  let stderr = "";
  const qpdf = await createModule({
    locateFile: () => wasmPath,
    noInitialRun: true,
    print: () => {},
    printErr: (s: string) => { stderr += s + "\n"; },
  });
  qpdf.FS.writeFile("/in.pdf", input);
  let code: number;
  try {
    code = qpdf.callMain(args("/in.pdf", "/out.pdf"));
  } catch (e) {
    // Emscripten signals a non-zero exit by throwing ExitStatus.
    code = typeof (e as { status?: number }).status === "number" ? (e as { status: number }).status : 2;
  }
  let out: Uint8Array | undefined;
  try { out = qpdf.FS.readFile("/out.pdf"); } catch { /* no output */ }
  // qpdf exit code 3 = success with warnings
  return { code, out: code === 0 || code === 3 ? out : undefined, stderr };
}

/**
 * qpdf's stderr isn't exposed by this wasm build and its --is-encrypted exit codes are unreliable here,
 * so look for the /Encrypt entry that every encrypted PDF carries in its (never-compressed) trailer.
 */
export function isEncrypted(input: Uint8Array): boolean {
  const tail = input.subarray(Math.max(0, input.length - 64 * 1024));
  const head = input.subarray(0, Math.min(input.length, 64 * 1024)); // linearized files keep the trailer near the start
  const has = (b: Uint8Array) => new TextDecoder("latin1").decode(b).includes("/Encrypt");
  return has(tail) || has(head);
}

export function qpdfFailed(input: Uint8Array, file: string, givenPassword: string): never {
  if (isEncrypted(input)) {
    throw new ToolError(givenPassword ? `The password for “${file}” isn't correct.` : `“${file}” needs its password to be unlocked.`, file);
  }
  throw new ToolError(`“${file}” couldn't be processed. It may be damaged.`, file);
}
