const concertTabs = [
  "artistDetail",
  "concertInfo",
  "setlist",
  "community",
] as const;
type ConcertTab = (typeof concertTabs)[number];
const sections = ["schedule", "concertInfo", "merchandise"] as const;
type ConcertSection = (typeof sections)[number];
type ReadyState = {
  concertId: number;
  initialTab: ConcertTab;
  initialSection: ConcertSection | null;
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

export function parseMdConcertId(pathname: string): number | null {
  const match = /^\/app\/md\/([1-9]\d*)\/?$/.exec(pathname);
  if (!match) return null;
  const concertId = Number(match[1]);
  return Number.isSafeInteger(concertId) ? concertId : null;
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

export function openMdTicket(url: string): void {
  getHandlers()?.concertEvents?.postMessage({
    action: "openExternal",
    payload: { kind: "ticket", url, canSetInterest: false },
  });
}
