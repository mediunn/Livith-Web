import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./app/fonts.css";
import "./app/index.css";
import { AppConcertPreview } from "./pages/AppConcertPreview";
import { getConcertAppID } from "./shared/lib/webview/concertBridge";

const id = getConcertAppID(window.location.pathname);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {id === null ? <p role="alert">유효하지 않은 공연 주소예요.</p> : <AppConcertPreview id={id} />}
  </StrictMode>,
);
