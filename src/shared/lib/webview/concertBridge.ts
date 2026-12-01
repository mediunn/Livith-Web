export const concertTabs = ["artistDetail", "concertInfo", "setlist", "community"] as const;
export type ConcertTab = (typeof concertTabs)[number];
const sections = ["schedule", "concertInfo", "merchandise"] as const;
export type ConcertSection = (typeof sections)[number];
export type ReadyState = { concertId: number; initialTab: ConcertTab; initialSection: ConcertSection | null };

type Handler = { postMessage: (message: unknown) => unknown };
function getHandlers() {
  return (window as unknown as { webkit?: { messageHandlers?: Record<string, Handler> } })
    .webkit?.messageHandlers;
}

export function getConcertAppID(pathname: string): number | null {
  const match = /^\/app\/concert\/([1-9]\d*)\/?$/.exec(pathname);
  const id = Number(match?.[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function parseConcertReady(reply: unknown, id: number): ReadyState {
  if (!reply || typeof reply !== "object") throw new Error("INVALID_READY");
  const { status, data } = reply as { status?: unknown; data?: Partial<ReadyState> | null };
  if (status !== "success" || !data || data.concertId !== id ||
      !data.initialTab || !concertTabs.includes(data.initialTab) ||
      !(data.initialSection === null || (data.initialSection && sections.includes(data.initialSection)))) {
    throw new Error("INVALID_READY");
  }
  return { concertId: id, initialTab: data.initialTab, initialSection: data.initialSection };
}

export async function requestConcertReady(id: number): Promise<ReadyState> {
  const bridge = getHandlers()?.concertBridge;
  if (!bridge) throw new Error("NO_CONCERT_BRIDGE");
  return parseConcertReady(await bridge.postMessage({ action: "ready", payload: {} }), id);
}

export function setConcertHeader(title: string): void {
  if (title.trim() && title.length <= 500) {
    getHandlers()?.concertEvents?.postMessage({ action: "setHeader", payload: { title } });
  }
}
