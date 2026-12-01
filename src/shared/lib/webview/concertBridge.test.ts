import { afterEach, describe, expect, it, vi } from "vitest";
import { getConcertAppID, parseConcertReady, requestConcertReady } from "./concertBridge";

afterEach(() => vi.unstubAllGlobals());

describe("concert WebView entry", () => {
  it("does not fall back to browser login when the native channel is absent", async () => {
    vi.stubGlobal("window", {});
    await expect(requestConcertReady(102)).rejects.toThrow("NO_CONCERT_BRIDGE");
  });

  it("requests only ready and reads the reply from that invocation", async () => {
    const data = { concertId: 102, initialTab: "setlist", initialSection: null };
    const postMessage = vi.fn().mockResolvedValue({ status: "success", data });
    vi.stubGlobal("window", { webkit: { messageHandlers: { concertBridge: { postMessage } } } });
    await expect(requestConcertReady(102)).resolves.toEqual(data);
    expect(postMessage).toHaveBeenCalledWith({ action: "ready", payload: {} });
  });

  it("accepts only a safe ID on the app concert path", () => {
    expect(getConcertAppID("/app/concert/102")).toBe(102);
    for (const path of ["/concert/102", "/app/concert/0", "/app/concert/1e2", "/app/concert/9007199254740992", "/app/concert/3/other"]) {
      expect(getConcertAppID(path)).toBeNull();
    }
  });

  it("uses the tab and section from the app only if its concert matches", () => {
    const data = { concertId: 102, initialTab: "concertInfo", initialSection: "merchandise" };
    expect(parseConcertReady({ status: "success", data }, 102)).toEqual(data);
    expect(() => parseConcertReady({ status: "success", data }, 99)).toThrow("INVALID_READY");
    expect(() => parseConcertReady({ status: "success", data: { ...data, initialSection: "wrong" } }, 102)).toThrow("INVALID_READY");
    expect(() => parseConcertReady({ status: "error" }, 102)).toThrow("INVALID_READY");
  });
});
