import { useLocation, useParams } from "react-router-dom";
import SetlistDetail from "../entities/setlist/ui/SetlistDetail";
import ListHeader from "../shared/ui/ListHeader";
import SetlistSongList from "../entities/setlist/ui/SetlistSongList";
import { useEffect, useRef, useState } from "react";
import { useRecoilState } from "recoil";
import { userState } from "../shared/lib/recoil/atoms/userState";
import LoginModal from "../features/auth/ui/LoginModal";
import { toast } from "react-toastify";
import LoginSnackbar from "../shared/ui/Snackbar/LoginSnackbar";
import useSetlistDetail from "../features/setlist/model/useSetlistDetail";
import { isSetlistWebView, sendNativeHeader } from "../shared/lib/webview/setlistBridge";

function SetlistDetailPage() {
  const { setlistId, concertId, setlistTitle } = useParams();
  const location = useLocation();
  const isAppEntry = location.pathname.startsWith("/app/setlist/");
  const isAppWebView = isSetlistWebView();
  const showsNativeHeader =
    isAppEntry &&
    isAppWebView &&
    typeof window.webkit?.messageHandlers?.setlistNativeHeader?.postMessage ===
      "function";
  const { data: setlist } = useSetlistDetail({
    concertId: Number(concertId),
    setlistId: Number(setlistId),
  });
  const [setlistType, setSetlistType] = useState<string | null>(null);
  const [user] = useRecoilState(userState);
  const effectRan = useRef(false); // 실행 여부 추적
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [hasNativeHeader, setHasNativeHeader] = useState(false);

  useEffect(() => {
    setHasNativeHeader(sendNativeHeader(setlistTitle || setlist?.title || ""));
  }, [setlistTitle, setlist?.title]);

  const [viewedSetlists, setViewedSetlists] = useState<string[]>(() => {
    const stored = sessionStorage.getItem("viewedSetlists");
    return stored ? JSON.parse(stored) : [];
  });

  // 페이지 진입 시 스크롤 맨 위로 이동
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (effectRan.current) return; // 이미 실행됐으면 중단
    effectRan.current = true;
    if (!setlistId) return;

    // 로그인 유저는 기록 저장 안 함
    if (isAppWebView || user) return;

    // 이미 로그인 유도 토스트 띄운 경우 중단
    if (sessionStorage.getItem("loginToastShown") === "true") return;

    // 이미 3개 이상 본 경우 추가 중단
    if (viewedSetlists.length >= 3) return;

    // 이미 본 세트리스트인지 체크
    if (!viewedSetlists.includes(setlistId)) {
      const newViewed = [...viewedSetlists, setlistId];
      sessionStorage.setItem("viewedSetlists", JSON.stringify(newViewed));

      // 3개 열람 시 토스트
      if (newViewed.length === 3) {
        toast(
          <LoginSnackbar
            message="셋리스트"
            onLoginClick={() => {
              setIsLoginModalOpen(true);
              toast.dismiss();
            }}
          />,
          { position: "top-center", autoClose: 3000, pauseOnFocusLoss: false }
        );
        sessionStorage.setItem("loginToastShown", "true");
      }
    }
  }, [setlistId, isAppWebView]);

  return (
    <div className="select-none">
      {!showsNativeHeader && !hasNativeHeader && <ListHeader
        title={setlistTitle || setlist?.title}
        onBackClick={
          isAppEntry && isAppWebView
            ? () => {
                window.webkit?.messageHandlers?.setlistWebView?.postMessage("close");
              }
            : undefined
        }
      />}
      <SetlistDetail
        concertId={Number(concertId)}
        setlistId={Number(setlistId)}
        setSetlistType={setSetlistType}
      />
      <SetlistSongList
        setlistId={Number(setlistId)}
        setlistType={setlistType}
      />
      {!isAppWebView && (
        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          type="concertInfo"
        />
      )}
    </div>
  );
}
export default SetlistDetailPage;
