import { afterEach, describe, expect, it, vi } from "vitest";
import { reportConcertInfo } from "../../../entities/concert/utils/reportConcertInfo";
import {
  openMdTicket,
  parseMdConcertId,
  requestConcertReady,
} from "./concertBridge";

afterEach(() => vi.unstubAllGlobals());

it("preserves browser report analytics and navigation", () => {
  const track = vi.fn();
  const location = { href: "" };
  vi.stubGlobal("window", { amplitude: { track }, location });

  reportConcertInfo("click_report_schedule");

  expect(track).toHaveBeenCalledExactlyOnceWith("click_report_schedule");
  expect(location.href).toBe("https://forms.gle/aMj5C4LhDcMzueWz5");
});

it("sends the MD ticket link using the existing iOS event", () => {
  const postMessage = vi.fn();
  vi.stubGlobal("window", {
    webkit: { messageHandlers: { concertEvents: { postMessage } } },
  });

  openMdTicket("https://example.com");

  expect(postMessage).toHaveBeenCalledExactlyOnceWith({
    action: "openExternal",
    payload: { kind: "ticket", url: "https://example.com" },
  });
});

describe("MD WebView entry", () => {
  it("does not fall back to browser login when the native channel is absent", async () => {
    vi.stubGlobal("window", {});
    await expect(requestConcertReady(102)).rejects.toThrow("NO_CONCERT_BRIDGE");
  });

  it("accepts a successful ready reply with the expected concert ID", async () => {
    const postMessage = vi.fn().mockResolvedValue({
      status: "success",
      data: { concertId: 102 },
    });
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });
    await expect(requestConcertReady(102)).resolves.toBeUndefined();
    expect(postMessage).toHaveBeenCalledWith({ action: "ready", payload: {} });
  });

  it("parses only MD paths with a positive, safe concert ID", () => {
    expect(parseMdConcertId("/app/md/102")).toBe(102);
    expect(parseMdConcertId("/app/md/102/")).toBe(102);

    for (const path of [
      "/app/concert/102",
      "/concert/102",
      "/md/102",
      "/app/setlist/7/102",
      "/app/md/0",
      "/app/md/1e2",
      "/app/md/9007199254740992",
      "/app/md/102/extra",
    ]) {
      expect(parseMdConcertId(path)).toBeNull();
    }
  });

  it("rejects failed replies and replies without the expected concert ID", async () => {
    const postMessage = vi.fn();
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });

    for (const reply of [
      { status: "error", data: { concertId: 102 } },
      { status: "success" },
      { status: "success", data: { concertId: 99 } },
    ]) {
      postMessage.mockResolvedValue(reply);
      await expect(requestConcertReady(102)).rejects.toThrow("INVALID_READY");
    }
  });
});
