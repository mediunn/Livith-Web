type Handler = { postMessage: (message: unknown) => unknown };
function getHandlers() {
  return (
    window as unknown as {
      webkit?: { messageHandlers?: Record<string, Handler> };
    }
  ).webkit?.messageHandlers;
}

export function parseMdConcertId(pathname: string): number | null {
  const match = /^\/app\/md\/([1-9]\d*)\/?$/.exec(pathname);
  if (!match) return null;
  const concertId = Number(match[1]);
  return Number.isSafeInteger(concertId) ? concertId : null;
}

export async function requestMdReady(concertId: number): Promise<void> {
  const bridge = getHandlers()?.mdBridge;
  if (!bridge) throw new Error("NO_MD_BRIDGE");

  const reply = await bridge.postMessage({ action: "ready", payload: {} });
  if (!reply || typeof reply !== "object") throw new Error("INVALID_READY");
  const { status, data } = reply as {
    status?: unknown;
    data?: { concertId?: unknown } | null;
  };
  if (status !== "success" || data?.concertId !== concertId) {
    throw new Error("INVALID_READY");
  }
}

export function openMdTicket(url: string): void {
  getHandlers()?.mdEvents?.postMessage({
    action: "openExternal",
    payload: { kind: "ticket", url },
  });
}
