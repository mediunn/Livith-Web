export const concertTabs = [
  "artistDetail",
  "concertInfo",
  "setlist",
  "community",
] as const;
export type ConcertTab = (typeof concertTabs)[number];
export type ConcertClickEvent =
  | "click_interest_concert_detail"
  | "click_artist_detail_segment"
  | "click_concert_detail_segment"
  | "click_setlist_segment_detail"
  | "click_report_artist_info"
  | "click_report_fan_tips"
  | "click_report_concert_info"
  | "click_report_schedule"
  | "click_report_setlist_section"
  | "click_setlist_cell";
const sections = ["schedule", "concertInfo", "merchandise"] as const;
export type ConcertSection = (typeof sections)[number];
export type ReadyState = {
  concertId: number;
  initialTab: ConcertTab;
  initialSection: ConcertSection | null;
};

export type ConcertCommentCursor = { createdAt: string; id: number };
type ConcertComment = ConcertCommentCursor & {
  nickname: string;
  content: string;
  isMine: boolean;
};
type ConcertCommentPage = {
  data: ConcertComment[];
  cursor: ConcertCommentCursor | null;
  totalCount: number;
};

type Handler = { postMessage: (message: unknown) => unknown };
function getHandlers() {
  return (
    window as unknown as {
      webkit?: { messageHandlers?: Record<string, Handler> };
    }
  ).webkit?.messageHandlers;
}

function requireConcertBridge() {
  const bridge = getHandlers()?.concertBridge;
  if (!bridge) throw new Error("NO_CONCERT_BRIDGE");
  return bridge;
}

export type ConcertAppPage = "concert" | "md";

export function parseConcertAppPath(
  pathname: string,
): { page: ConcertAppPage; concertId: number } | null {
  const match = /^\/app\/(concert|md)\/([1-9]\d*)\/?$/.exec(pathname);
  if (!match) return null;
  const concertId = Number(match[2]);
  if (!Number.isSafeInteger(concertId)) return null;
  return { page: match[1] === "md" ? "md" : "concert", concertId };
}

export function parseConcertReady(reply: unknown, id: number): ReadyState {
  if (!reply || typeof reply !== "object") throw new Error("INVALID_READY");
  const { status, data } = reply as {
    status?: unknown;
    data?: Partial<ReadyState> | null;
  };
  if (
    status !== "success" ||
    !data ||
    data.concertId !== id ||
    !data.initialTab ||
    !concertTabs.includes(data.initialTab) ||
    !(
      data.initialSection === null ||
      (data.initialSection && sections.includes(data.initialSection))
    )
  ) {
    throw new Error("INVALID_READY");
  }
  return {
    concertId: id,
    initialTab: data.initialTab,
    initialSection: data.initialSection,
  };
}

export async function requestConcertReady(id: number): Promise<ReadyState> {
  const bridge = requireConcertBridge();
  return parseConcertReady(
    await bridge.postMessage({ action: "ready", payload: {} }),
    id,
  );
}

function isCommentCursor(value: unknown): value is ConcertCommentCursor {
  if (!value || typeof value !== "object") return false;
  const { id, createdAt } = value as Partial<ConcertCommentCursor>;
  return (
    typeof id === "number" &&
    Number.isSafeInteger(id) &&
    id > 0 &&
    typeof createdAt === "string" &&
    createdAt.length > 0 &&
    createdAt.length <= 64
  );
}

function isConcertComment(value: unknown): value is ConcertComment {
  if (!isCommentCursor(value)) return false;
  const { nickname, content, isMine } = value as Partial<ConcertComment>;
  return (
    typeof nickname === "string" &&
    typeof content === "string" &&
    typeof isMine === "boolean"
  );
}

export async function requestConcertComments(
  concertId: number,
  cursor: ConcertCommentCursor | null,
): Promise<ConcertCommentPage> {
  const bridge = requireConcertBridge();

  const reply: unknown = await bridge.postMessage({
    action: "getComments",
    payload: { concertId, cursor, size: 15 },
  });
  if (!reply || typeof reply !== "object") throw new Error("INVALID_COMMENTS");

  const { status, data, error } = reply as {
    status?: unknown;
    data?: Partial<ConcertCommentPage>;
    error?: { code?: unknown };
  };
  if (status === "cancelled") throw new Error("CANCELLED");
  if (status === "error") {
    throw new Error(
      typeof error?.code === "string" ? error.code : "UNKNOWN_ERROR",
    );
  }
  if (status !== "success" || !data) throw new Error("INVALID_COMMENTS");

  const { data: comments, cursor: nextCursor, totalCount } = data;
  if (
    !Array.isArray(comments) ||
    !comments.every(isConcertComment) ||
    !(nextCursor === null || isCommentCursor(nextCursor)) ||
    typeof totalCount !== "number" ||
    !Number.isSafeInteger(totalCount) ||
    totalCount < 0
  ) {
    throw new Error("INVALID_COMMENTS");
  }
  return { data: comments, cursor: nextCursor, totalCount };
}

export type ConcertCommentAction = "deleteComment" | "reportComment";

export async function requestConcertCommentAction(
  action: ConcertCommentAction,
  concertId: number,
  commentId: number,
): Promise<"success" | "cancelled" | "error"> {
  const bridge = requireConcertBridge();

  const reply: unknown = await bridge.postMessage({
    action,
    payload: { concertId, commentId },
  });
  if (reply && typeof reply === "object" && "status" in reply) {
    if (
      reply.status === "success" ||
      reply.status === "cancelled" ||
      reply.status === "error"
    ) {
      return reply.status;
    }
  }
  throw new Error("INVALID_COMMENT_ACTION_REPLY");
}

export async function requestConcertInterest(
  action: "getInterest" | "addInterest" | "removeInterest",
  concertId: number,
): Promise<boolean> {
  const bridge = requireConcertBridge();

  const reply = (await bridge.postMessage({
    action,
    payload: { concertId },
  })) as { status?: unknown; data?: { isInterested?: unknown } } | null;
  if (reply?.status === "success" && typeof reply.data?.isInterested === "boolean") {
    return reply.data.isInterested;
  }
  throw new Error("CONCERT_INTEREST_FAILED");
}

export function selectConcertTab(tab: ConcertTab): void {
  getHandlers()?.concertEvents?.postMessage({
    action: "selectTab",
    payload: { tab },
  });
}

export function trackConcertClick(name: ConcertClickEvent): void {
  try {
    getHandlers()?.concertEvents?.postMessage({
      action: "track",
      payload: { name },
    });
  } catch {
    // Tracking must not interrupt the action that the user selected.
  }
}

export function openConcertSetlist(concertId: number, setlistId: number): void {
  if (!Number.isSafeInteger(setlistId) || setlistId < 1) return;

  getHandlers()?.concertEvents?.postMessage({
    action: "openSetlist",
    payload: { concertId, setlistId },
  });
}

type ConcertExternalLink =
  | { kind: "ticket"; url: string; canSetInterest: boolean }
  | { kind: "report" | "instagram" | "twitter"; url: string };

export function openConcertMd(concertId: number): void {
  getHandlers()?.concertEvents?.postMessage({
    action: "openMD",
    payload: { concertId },
  });
}

export function openConcertExternal(link: ConcertExternalLink): void {
  getHandlers()?.concertEvents?.postMessage({
    action: "openExternal",
    payload: link,
  });
}

export function onConcertInterestChanged(
  concertId: number,
  onChanged: () => void,
): () => void {
  const listener = (event: Event) => {
    if (!(event instanceof CustomEvent)) return;
    if (
      event.detail?.event === "interestChanged" &&
      event.detail?.payload?.concertId === concertId
    ) {
      onChanged();
    }
  };
  window.addEventListener("livith:concert", listener);
  return () => window.removeEventListener("livith:concert", listener);
}

export function onConcertCommentCreated(
  concertId: number,
  onCreated: () => void,
): () => void {
  const listener = (event: Event) => {
    if (!(event instanceof CustomEvent)) return;
    const detail = event.detail as {
      event?: unknown;
      payload?: { concertId?: unknown };
    } | null;
    if (
      detail?.event === "commentCreated" &&
      detail.payload?.concertId === concertId
    ) {
      onCreated();
    }
  };
  window.addEventListener("livith:concert", listener);
  return () => window.removeEventListener("livith:concert", listener);
}

export function setConcertHeader(title: string): void {
  if (title.trim() && title.length <= 500) {
    getHandlers()?.concertEvents?.postMessage({
      action: "setHeader",
      payload: { title },
    });
  }
}
