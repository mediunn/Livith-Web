import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ConcertDetailSections, {
  type ConcertDetailSectionsProps,
} from "./ConcertDetailSections";
import ConcertSettingSnackBar from "../../../features/interest/ui/ConcertSettingSnackBar";
import { ConcertStatus } from "../../../entities/concert/types";

type ConcertTabPanelProps = Omit<
  ConcertDetailSectionsProps,
  "onTicketClick" | "onOpenMd" | "ticketReturnNotice"
> & {
  concertId: number;
  status: string;
};

function ConcertTabPanel({
  concertId,
  ticketUrl,
  schedules,
  concertRequiredInfo,
  mdList,
  status,
  focusTarget,
}: ConcertTabPanelProps) {
  const navigate = useNavigate();
  const [showSnackBar, setShowSnackBar] = useState(false);

  // visibilitychange 기반 복귀 감지
  useEffect(() => {
    const handleVisibilityChange = () => {
      const ticketOpened = localStorage.getItem("ticketOpened");

      if (document.visibilityState === "visible" && ticketOpened === "true") {
        // 다음 복귀 감지를 위해 localStorage 초기화
        localStorage.removeItem("ticketOpened");

        if (status !== ConcertStatus.CANCELED) {
          setShowSnackBar(true); // 티켓 예매 페이지에서 복귀 시 SnackBar 표시
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const handleTicketClick = () => {
    window.open(ticketUrl, "_blank");
    // 티켓 웹사이트 버튼을 클릭하여 새 탭을 열었음을 기록
    localStorage.setItem("ticketOpened", "true");
  };

  return (
    <ConcertDetailSections
      ticketUrl={ticketUrl}
      schedules={schedules}
      concertRequiredInfo={concertRequiredInfo}
      mdList={mdList}
      focusTarget={focusTarget}
      onTicketClick={handleTicketClick}
      onOpenMd={() => navigate(`/md/${concertId}`)}
      ticketReturnNotice={
        showSnackBar && (
          <div className="fixed bottom-16 left-[50vw] -translate-x-1/2 w-[88%] max-w-400 z-50">
            <ConcertSettingSnackBar
              id={concertId}
              onClose={() => setShowSnackBar(false)}
            />
          </div>
        )
      }
    />
  );
}

export default ConcertTabPanel;
