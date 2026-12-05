import { reportConcertInfo, useIsConcertDetailWebView } from "./ConcertDetailWebViewContext";
import SmallReportBtn from "../../../shared/ui/SmallReportButton/SmallReportButton";
import ConcertInfoCarousel from "../../../widgets/ConcertInfoCarousel";
import { ConcertRequired } from "../api/getConcertRequiredInfo";

type RequiredInfoProps = {
  concertRequiredInfo: ConcertRequired[];
  ticketUrl: string;
  onTicketClick?: () => void;
};

function RequiredInfo({
  concertRequiredInfo,
  ticketUrl,
  onTicketClick,
}: RequiredInfoProps) {
  const isAppWebView = useIsConcertDetailWebView();
  const handleClick = () => {
    reportConcertInfo(isAppWebView, "click_report_concert_info");
  };

  return (
    <>
      <div className="mx-16">
        <div className="pt-30 pb-20 flex justify-between items-end">
          <p className="text-grayScaleWhite text-Body1-sm font-semibold font-NotoSansKR">
            콘서트 필수 정보
            <br />
            빠르게 확인해요
          </p>

          <SmallReportBtn
            onClick={handleClick}
            className="border border-solid border-grayScaleBlack80"
            label="정보 제보"
          />
        </div>
        {concertRequiredInfo && (
          <ConcertInfoCarousel
            concertRequiredInfo={concertRequiredInfo}
            ticketUrl={isAppWebView && !onTicketClick ? "" : ticketUrl}
            onTicketClick={onTicketClick}
          />
        )}
      </div>
    </>
  );
}

export default RequiredInfo;
