import { createContext, useContext } from "react";
import {
  openConcertExternal,
  trackConcertClick,
  type ConcertClickEvent,
} from "../../../shared/lib/webview/concertBridge";

export const ConcertDetailReadOnly = createContext(false);
export const concertReportUrl = "https://forms.gle/aMj5C4LhDcMzueWz5";

export function useConcertDetailReadOnly() {
  return useContext(ConcertDetailReadOnly);
}

export function reportConcertInfo(inApp: boolean, analyticsEvent: ConcertClickEvent) {
  if (inApp) {
    trackConcertClick(analyticsEvent);
    openConcertExternal({ kind: "report", url: concertReportUrl });
    return;
  }
  window.amplitude.track(analyticsEvent);
  window.location.href = concertReportUrl;
}
