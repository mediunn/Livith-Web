import { useEffect, useRef, type ReactNode } from "react";
import ScheduleInfo from "./ScheduleInfo";
import RequiredInfo from "./RequiredInfo";
import MdInfo from "./MdInfo";
import TicketWebsiteBtn from "./TicketWebsiteBtn";
import type { Schedule } from "../api/getSchedule";
import type { ConcertRequired } from "../api/getConcertRequiredInfo";
import type { Md } from "../api/getMd";

export interface ConcertDetailSectionsProps {
  ticketUrl: string;
  schedules: Schedule[] | null;
  concertRequiredInfo: ConcertRequired[] | null;
  mdList: Md[] | null;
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
  mdList,
  focusTarget,
  onTicketClick,
  onOpenMd,
  ticketReturnNotice,
}: ConcertDetailSectionsProps) {
  const scheduleRef = useRef<HTMLDivElement>(null);
  const mdRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const targets = {
      schedule: scheduleRef,
      md: mdRef,
    };
    if (focusTarget !== "schedule" && focusTarget !== "md") return;

    const timer = window.setTimeout(
      () =>
        targets[focusTarget].current?.scrollIntoView({ behavior: "smooth" }),
      100,
    );
    return () => window.clearTimeout(timer);
  }, [focusTarget]);

  return (
    <>
      {!!schedules?.length && (
        <div ref={scheduleRef}>
          <ScheduleInfo schedules={schedules} showReportButton />
        </div>
      )}
      {ticketUrl && (
        <div className="mx-16 mt-10">
          <TicketWebsiteBtn
            ticketUrl={ticketUrl}
            onClick={onTicketClick}
          />
        </div>
      )}
      {ticketReturnNotice}
      {!!concertRequiredInfo?.length && (
        <div>
          <RequiredInfo
            concertRequiredInfo={concertRequiredInfo}
            ticketUrl={ticketUrl}
          />
        </div>
      )}
      {!!mdList?.length && (
        <div ref={mdRef}>
          <MdInfo mdList={mdList} mdCount={mdList.length} onOpenMd={onOpenMd} />
        </div>
      )}
    </>
  );
}
