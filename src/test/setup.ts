import { vi } from "vitest";
// Direct route-handler tests run outside Next's request cache context; HTTP tests exercise the real implementation.
vi.mock("next/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/cache")>()),
  revalidateTag: vi.fn(),
}));
