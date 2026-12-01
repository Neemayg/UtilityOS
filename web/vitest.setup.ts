import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Unmount rendered components between tests (no vitest globals, so RTL can't auto-register this).
afterEach(() => cleanup());
