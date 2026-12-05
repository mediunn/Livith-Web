import { afterEach, describe, expect, it, vi } from "vitest";
import { reportConcertInfo } from "../../../entities/concert/ui/ConcertDetailReadOnly";
import {
  getConcertAppID,
  parseConcertReady,
  requestConcertComments,
  requestConcertCommentAction,
  requestConcertInterest,
  onConcertCommentCreated,
  openConcertSetlist,
  openConcertMd,
  openConcertExternal,
  onConcertInterestChanged,
  selectConcertTab,
  trackConcertClick,
  requestConcertReady,
} from "./concertBridge";

afterEach(() => vi.unstubAllGlobals());

describe("concert click analytics", () => {
  it("sends each app click to iOS without recording it in the browser", () => {
    const postMessage = vi.fn();
    const track = vi.fn();
    vi.stubGlobal("window", {
      amplitude: { track },
      webkit: { messageHandlers: { concertEvents: { postMessage } } },
    });

    trackConcertClick("click_artist_detail_segment");
    reportConcertInfo(true, "click_report_artist_info");

    expect(postMessage.mock.calls).toEqual([
      [{ action: "track", payload: { name: "click_artist_detail_segment" } }],
      [{ action: "track", payload: { name: "click_report_artist_info" } }],
      [{
        action: "openExternal",
        payload: { kind: "report", url: "https://forms.gle/aMj5C4LhDcMzueWz5" },
      }],
    ]);
    expect(track).not.toHaveBeenCalled();
  });

  it("preserves browser report analytics and navigation", () => {
    const track = vi.fn();
    const location = { href: "" };
    vi.stubGlobal("window", { amplitude: { track }, location });

    reportConcertInfo(false, "click_report_schedule");

    expect(track).toHaveBeenCalledExactlyOnceWith("click_report_schedule");
    expect(location.href).toBe("https://forms.gle/aMj5C4LhDcMzueWz5");
  });
});

it("keeps MD route IDs separate and sends MD and external navigation to iOS", () => {
  const postMessage = vi.fn();
  vi.stubGlobal("window", {
    webkit: { messageHandlers: { concertEvents: { postMessage } } },
  });
  expect(getConcertAppID("/app/md/102", "md")).toBe(102);
  expect(getConcertAppID("/app/md/102")).toBeNull();
  expect(getConcertAppID("/app/md/102/extra", "md")).toBeNull();

  openConcertMd(102);
  openConcertExternal({ kind: "instagram", url: "https://www.instagram.com/band/" });
  openConcertExternal({ kind: "ticket", url: "https://example.com", canSetInterest: false });
  expect(postMessage.mock.calls).toEqual([
    [{ action: "openMD", payload: { concertId: 102 } }],
    [{
      action: "openExternal",
      payload: { kind: "instagram", url: "https://www.instagram.com/band/" },
    }],
    [{
      action: "openExternal",
      payload: { kind: "ticket", url: "https://example.com", canSetInterest: false },
    }],
  ]);
});

it("refreshes interest only for the matching concert and removes the listener", () => {
  const target = new EventTarget();
  vi.stubGlobal("window", target);
  const onChanged = vi.fn();
  const unsubscribe = onConcertInterestChanged(102, onChanged);
  const dispatch = (concertId: number) =>
    target.dispatchEvent(
      new CustomEvent("livith:concert", {
        detail: { event: "interestChanged", payload: { concertId } },
      }),
    );
  dispatch(103);
  dispatch(102);
  unsubscribe();
  dispatch(102);
  expect(onChanged).toHaveBeenCalledTimes(1);
});

it("opens an existing native setlist using only the concert and setlist IDs", () => {
  const postMessage = vi.fn();
  vi.stubGlobal("window", {
    webkit: { messageHandlers: { concertEvents: { postMessage } } },
  });

  openConcertSetlist(102, 7);
  for (const invalidId of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    openConcertSetlist(102, invalidId);
  }

  expect(postMessage.mock.calls).toEqual([
    [{ action: "openSetlist", payload: { concertId: 102, setlistId: 7 } }],
  ]);
});

describe("concert WebView interest", () => {
  it("forwards only the concert ID for each action and uses the native result", async () => {
    const postMessage = vi
      .fn()
      .mockResolvedValueOnce({ status: "success", data: { isInterested: false } })
      .mockResolvedValueOnce({ status: "success", data: { isInterested: true } })
      .mockResolvedValueOnce({ status: "success", data: { isInterested: false } });
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });

    await expect(requestConcertInterest("getInterest", 102)).resolves.toBe(false);
    await expect(requestConcertInterest("addInterest", 102)).resolves.toBe(true);
    await expect(requestConcertInterest("removeInterest", 102)).resolves.toBe(false);
    expect(postMessage.mock.calls).toEqual([
      [{ action: "getInterest", payload: { concertId: 102 } }],
      [{ action: "addInterest", payload: { concertId: 102 } }],
      [{ action: "removeInterest", payload: { concertId: 102 } }],
    ]);
  });

  it("does not treat errors or non-boolean replies as a change of interest", async () => {
    const postMessage = vi
      .fn()
      .mockResolvedValueOnce({ status: "error" })
      .mockResolvedValueOnce({ status: "success", data: { isInterested: "false" } });
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });
    await expect(requestConcertInterest("getInterest", 102)).rejects.toThrow(
      "CONCERT_INTEREST_FAILED",
    );
    await expect(requestConcertInterest("removeInterest", 102)).rejects.toThrow(
      "CONCERT_INTEREST_FAILED",
    );
  });
});

describe("concert WebView entry", () => {
  it("does not fall back to browser login when the native channel is absent", async () => {
    vi.stubGlobal("window", {});
    await expect(requestConcertReady(102)).rejects.toThrow("NO_CONCERT_BRIDGE");
  });

  it("requests only ready and reads the reply from that invocation", async () => {
    const data = {
      concertId: 102,
      initialTab: "setlist",
      initialSection: null,
    };
    const postMessage = vi.fn().mockResolvedValue({ status: "success", data });
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });
    await expect(requestConcertReady(102)).resolves.toEqual(data);
    expect(postMessage).toHaveBeenCalledWith({ action: "ready", payload: {} });
  });

  it("accepts only a safe ID on the app concert path", () => {
    expect(getConcertAppID("/app/concert/102")).toBe(102);
    for (const path of [
      "/concert/102",
      "/app/concert/0",
      "/app/concert/1e2",
      "/app/concert/9007199254740992",
      "/app/concert/3/other",
    ]) {
      expect(getConcertAppID(path)).toBeNull();
    }
  });

  it("uses the tab and section from the app only if its concert matches", () => {
    const data = {
      concertId: 102,
      initialTab: "concertInfo",
      initialSection: "merchandise",
    };
    expect(parseConcertReady({ status: "success", data }, 102)).toEqual(data);
    expect(() => parseConcertReady({ status: "success", data }, 99)).toThrow(
      "INVALID_READY",
    );
    expect(() =>
      parseConcertReady(
        { status: "success", data: { ...data, initialSection: "wrong" } },
        102,
      ),
    ).toThrow("INVALID_READY");
    expect(() => parseConcertReady({ status: "error" }, 102)).toThrow(
      "INVALID_READY",
    );
  });
});

describe("concert WebView comment input events", () => {
  it("notifies iOS whenever the selected concert tab changes", () => {
    const postMessage = vi.fn();
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertEvents: { postMessage } } },
    });
    selectConcertTab("community");
    selectConcertTab("setlist");
    expect(postMessage).toHaveBeenNthCalledWith(1, {
      action: "selectTab",
      payload: { tab: "community" },
    });
    expect(postMessage).toHaveBeenNthCalledWith(2, {
      action: "selectTab",
      payload: { tab: "setlist" },
    });
  });

  it("only accepts creation events for the current concert and cleans up its listener", () => {
    const target = new EventTarget();
    vi.stubGlobal("window", target);
    const onCreated = vi.fn();
    const unsubscribe = onConcertCommentCreated(102, onCreated);
    const dispatch = (event: string, concertId: number) =>
      target.dispatchEvent(
        new CustomEvent("livith:concert", {
          detail: { event, payload: { concertId } },
        }),
      );
    dispatch("resume", 102);
    dispatch("commentCreated", 103);
    dispatch("commentCreated", 102);
    unsubscribe();
    dispatch("commentCreated", 102);
    expect(onCreated).toHaveBeenCalledTimes(1);
  });
});

describe("concert WebView comment actions", () => {
  it("forwards only the concert and comment ID for each native action", async () => {
    const postMessage = vi
      .fn()
      .mockResolvedValueOnce({ status: "cancelled" })
      .mockResolvedValueOnce({ status: "success" });
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });

    await expect(
      requestConcertCommentAction("deleteComment", 102, 7),
    ).resolves.toBe("cancelled");
    await expect(
      requestConcertCommentAction("reportComment", 102, 8),
    ).resolves.toBe("success");
    expect(postMessage).toHaveBeenNthCalledWith(1, {
      action: "deleteComment",
      payload: { concertId: 102, commentId: 7 },
    });
    expect(postMessage).toHaveBeenNthCalledWith(2, {
      action: "reportComment",
      payload: { concertId: 102, commentId: 8 },
    });
  });

  it("distinguishes a native failure from an invalid bridge reply", async () => {
    const postMessage = vi
      .fn()
      .mockResolvedValueOnce({
        status: "error",
        error: { code: "SERVER_ERROR" },
      })
      .mockResolvedValueOnce({ status: "queued" });
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });

    await expect(
      requestConcertCommentAction("deleteComment", 102, 7),
    ).resolves.toBe("error");
    await expect(
      requestConcertCommentAction("deleteComment", 102, 7),
    ).rejects.toThrow("INVALID_COMMENT_ACTION_REPLY");
  });
});

describe("concert WebView comments", () => {
  const cursor = { id: 7, createdAt: "2026-12-02T14:12:11.012Z" };
  const comment = {
    id: 7,
    nickname: "관객",
    content: "공연이 기대돼요",
    createdAt: cursor.createdAt,
    isMine: true,
  };

  it("requests only the current concert page and preserves the native cursor", async () => {
    const page = { data: [comment], cursor, totalCount: 16 };
    const postMessage = vi
      .fn()
      .mockResolvedValue({ status: "success", data: page });
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });

    await expect(requestConcertComments(102, null)).resolves.toEqual(page);
    await expect(requestConcertComments(102, cursor)).resolves.toEqual(page);
    expect(postMessage).toHaveBeenNthCalledWith(1, {
      action: "getComments",
      payload: { concertId: 102, cursor: null, size: 15 },
    });
    expect(postMessage).toHaveBeenNthCalledWith(2, {
      action: "getComments",
      payload: { concertId: 102, cursor, size: 15 },
    });
  });

  it("rejects an invalid page instead of showing partial data", async () => {
    const page = {
      data: [{ ...comment, isMine: "true" }],
      cursor,
      totalCount: 16,
    };
    const postMessage = vi
      .fn()
      .mockResolvedValue({ status: "success", data: page });
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });

    await expect(requestConcertComments(102, null)).rejects.toThrow(
      "INVALID_COMMENTS",
    );
  });

  it("keeps transport errors out of the comment list", async () => {
    const postMessage = vi
      .fn()
      .mockResolvedValueOnce({
        status: "error",
        error: { code: "NETWORK_ERROR" },
      })
      .mockResolvedValueOnce({ status: "cancelled" });
    vi.stubGlobal("window", {
      webkit: { messageHandlers: { concertBridge: { postMessage } } },
    });

    await expect(requestConcertComments(102, null)).rejects.toThrow(
      "NETWORK_ERROR",
    );
    await expect(requestConcertComments(102, null)).rejects.toThrow(
      "CANCELLED",
    );
    vi.stubGlobal("window", {});
    await expect(requestConcertComments(102, null)).rejects.toThrow(
      "NO_CONCERT_BRIDGE",
    );
  });
});
