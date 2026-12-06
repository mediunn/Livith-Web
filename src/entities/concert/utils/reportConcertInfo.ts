export function reportConcertInfo(analyticsEvent: string): void {
  window.amplitude.track(analyticsEvent);
  window.location.href = "https://forms.gle/aMj5C4LhDcMzueWz5";
}
