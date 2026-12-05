import { createContext, useContext } from "react";
import {
  openConcertExternal,
  trackConcertClick,
  type ConcertClickEvent,
} from "../../../shared/lib/webview/concertBridge";

export const ConcertDetailWebViewContext = createContext(false);
export const concertReportUrl = "https://forms.gle/aMj5C4LhDcMzueWz5";

export function useIsConcertDetailWebView() {
  return useContext(ConcertDetailWebViewContext);
}

export function reportConcertInfo(isAppWebView: boolean, analyticsEvent: ConcertClickEvent) {
  if (isAppWebView) {
    trackConcertClick(analyticsEvent);
    openConcertExternal({ kind: "report", url: concertReportUrl });
    return;
  }
  window.amplitude.track(analyticsEvent);
  window.location.href = concertReportUrl;
}
