import { useEffect, useRef, type ReactNode } from "react";
import ScheduleInfo from "./ScheduleInfo";
import RequiredInfo from "./RequiredInfo";
import MdInfo from "./MdInfo";
import TicketWebsiteBtn from "./TicketWebsiteBtn";
import { useIsConcertDetailWebView } from "./ConcertDetailWebViewContext";
import type { Schedule } from "../api/getSchedule";
import type { ConcertRequired } from "../api/getConcertRequiredInfo";
import type { Md } from "../api/getMd";

export interface ConcertDetailSectionsProps {
  ticketUrl: string;
  schedules: Schedule[] | null;
  concertRequiredInfo: ConcertRequired[] | null;
  mds: Md[] | null;
  focusTarget?:
    | "schedule"
    | "ticket"
    | "md"
    | "setlist"
    | "concertDetail"
    | null;
  onTicketClick?: () => void;
  onOpenMd?: () => void;
  ticketReturnNotice?: ReactNode;
}

export default function ConcertDetailSections({
  ticketUrl,
  schedules,
  concertRequiredInfo,
  mds,
  focusTarget,
  onTicketClick,
  onOpenMd,
  ticketReturnNotice,
}: ConcertDetailSectionsProps) {
  const isAppWebView = useIsConcertDetailWebView();
  const scheduleRef = useRef<HTMLDivElement>(null);
  const informationRef = useRef<HTMLDivElement>(null);
  const mdRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const targets = {
      schedule: scheduleRef,
      concertDetail: isAppWebView ? informationRef : undefined,
      md: mdRef,
    };
    if (!focusTarget || focusTarget === "ticket" || focusTarget === "setlist")
      return;

    const timer = window.setTimeout(
      () =>
        targets[focusTarget]?.current?.scrollIntoView({ behavior: "smooth" }),
      100,
    );
    return () => window.clearTimeout(timer);
  }, [focusTarget, isAppWebView]);

  const scrollMargin = isAppWebView ? "scroll-mt-[66px]" : undefined;

  return (
    <>
      {!!schedules?.length && (
        <div ref={scheduleRef} className={scrollMargin}>
          <ScheduleInfo schedules={schedules} showReportButton />
        </div>
      )}
      {ticketUrl && (
        <div className="mx-16 mt-10">
          <TicketWebsiteBtn
            ticketUrl={ticketUrl}
            onClick={onTicketClick}
            disabled={isAppWebView && !onTicketClick}
          />
        </div>
      )}
      {ticketReturnNotice}
      {!!concertRequiredInfo?.length && (
        <div ref={informationRef} className={scrollMargin}>
          <RequiredInfo
            concertRequiredInfo={concertRequiredInfo}
            ticketUrl={ticketUrl}
            onTicketClick={isAppWebView ? onTicketClick : undefined}
          />
        </div>
      )}
      {!!mds?.length && (
        <div ref={mdRef} className={scrollMargin}>
          <MdInfo mds={mds} mdCount={mds.length} onOpenMd={onOpenMd} />
        </div>
      )}
    </>
  );
}
