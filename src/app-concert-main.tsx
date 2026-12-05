import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./app/fonts.css";
import "./app/index.css";
import { ConcertWebViewPage } from "./pages/ConcertWebViewPage";
import { parseConcertAppPath } from "./shared/lib/webview/concertBridge";

const route = parseConcertAppPath(window.location.pathname);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {route ? (
      <ConcertWebViewPage id={route.concertId} page={route.page} />
    ) : (
      <p role="alert">유효하지 않은 공연 주소예요.</p>
    )}
  </StrictMode>,
);
