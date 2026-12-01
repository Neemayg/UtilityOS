import { describe, it, expect } from "vitest";
import { createJob, GENERIC_ERROR, type Executor, type JobState, type WorkerResult } from "./job";

function fakeExecutor(script: (p: (f: number, l?: string) => void) => Promise<WorkerResult>) {
  let cancelled = 0;
  const ex: Executor = {
    run: (_t, _f, _o, onProgress) => script(onProgress),
    cancel: () => { cancelled++; },
  };
  return { ex, cancelled: () => cancelled };
}

const out = { name: "a (merged).pdf", type: "application/pdf", data: new Blob(["x"]) };

describe("createJob", () => {
  it("reports progress in order, then done", async () => {
    const states: JobState[] = [];
    const { ex } = fakeExecutor(async (p) => { p(0.25, "file 1"); p(0.75); return { ok: true, outputs: [out] }; });
    await createJob(ex, (s) => states.push(s)).start("t", [], {});
    expect(states).toEqual([
      { status: "running", progress: 0 },
      { status: "running", progress: 0.25, label: "file 1" },
      { status: "running", progress: 0.75, label: undefined },
      { status: "done", outputs: [out] },
    ]);
  });

  it("cancel yields cancelled and ignores the late result", async () => {
    const states: JobState[] = [];
    let finish!: (r: WorkerResult) => void;
    const { ex, cancelled } = fakeExecutor(() => new Promise((r) => { finish = r; }));
    const job = createJob(ex, (s) => states.push(s));
    const running = job.start("t", [], {});
    job.cancel();
    finish({ ok: true, outputs: [out] });
    await running;
    expect(cancelled()).toBe(1);
    expect(states.at(-1)).toEqual({ status: "cancelled" });
    expect(states.some((s) => s.status === "done")).toBe(false);
  });

  it("keeps the failing file name from a tool error", async () => {
    const states: JobState[] = [];
    const { ex } = fakeExecutor(async () => ({ ok: false, message: "Password protected", file: "a.pdf" }));
    await createJob(ex, (s) => states.push(s)).start("t", [], {});
    expect(states.at(-1)).toEqual({ status: "error", message: "Password protected", file: "a.pdf" });
  });

  it("an executor crash becomes a generic error", async () => {
    const states: JobState[] = [];
    const { ex } = fakeExecutor(async () => { throw new Error("worker died"); });
    await createJob(ex, (s) => states.push(s)).start("t", [], {});
    expect(states.at(-1)).toEqual({ status: "error", message: GENERIC_ERROR });
  });

  it("cancel when idle does nothing", () => {
    const states: JobState[] = [];
    const { ex, cancelled } = fakeExecutor(async () => ({ ok: true, outputs: [] }));
    createJob(ex, (s) => states.push(s)).cancel();
    expect(states).toEqual([]);
    expect(cancelled()).toBe(0);
  });

  it("ignores a progress update that arrives after the result", async () => {
    const states: JobState[] = [];
    let late!: (f: number) => void;
    const { ex } = fakeExecutor(async (p) => { late = p; return { ok: true, outputs: [out] }; });
    await createJob(ex, (s) => states.push(s)).start("t", [], {});
    late(1);
    expect(states.at(-1)).toEqual({ status: "done", outputs: [out] });
  });

  it("clamps progress to 0..1", async () => {
    const states: JobState[] = [];
    const { ex } = fakeExecutor(async (p) => { p(1.7); p(-1); return { ok: true, outputs: [] }; });
    await createJob(ex, (s) => states.push(s)).start("t", [], {});
    expect(states.slice(1, 3).map((s) => (s as { progress: number }).progress)).toEqual([1, 0]);
  });
});
