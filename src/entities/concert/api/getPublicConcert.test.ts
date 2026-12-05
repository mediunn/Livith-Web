import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublicConcert } from "./getPublicConcert";

afterEach(() => vi.unstubAllGlobals());

describe("app concert public API", () => {
  it("reads the requested public resource without credentials or auth headers", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });
    vi.stubGlobal("fetch", fetch);
    const signal = new AbortController().signal;
    await expect(getPublicConcert(102, "schedule", signal)).resolves.toEqual([]);
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/concerts\/102\/schedule$/), {
      credentials: "omit", signal,
    });
  });

  it("does not retry a 401 or send an API request for an invalid ID", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: false, status: 401 });
    vi.stubGlobal("fetch", fetch);
    await expect(getPublicConcert(102, "")).rejects.toThrow("CONCERT_READ_FAILED");
    await expect(getPublicConcert(0, "")).rejects.toThrow("INVALID_CONCERT");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
