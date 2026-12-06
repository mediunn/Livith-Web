import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./app/fonts.css";
import "./app/index.css";
import { MdWebViewPage } from "./pages/MdWebViewPage";
import { parseMdConcertId } from "./shared/lib/webview/concertBridge";

const concertId = parseMdConcertId(window.location.pathname);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {concertId !== null ? (
      <MdWebViewPage concertId={concertId} />
    ) : (
      <p role="alert">유효하지 않은 공연 주소예요.</p>
    )}
  </StrictMode>,
);
