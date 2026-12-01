import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { getPublicConcert } from "../entities/concert/api/getPublicConcert";
import { concertTabs, requestConcertReady, setConcertHeader, type ConcertTab, type ReadyState, type ConcertSection } from "../shared/lib/webview/concertBridge";
import { formatDateRange } from "../shared/utils/formatDateRange";
import { getImageSrc } from "../shared/utils/getImageSrc";

const queries = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
const labels = ["아티스트 상세", "콘서트 상세", "셋리스트", "소통·댓글"];

function Retry({ retry }: { retry: () => void }) {
  return <div role="alert" className="p-20">공연 정보를 불러오지 못했어요. <button type="button" onClick={retry}>다시 시도</button></div>;
}

function AppConcertBody({ ready }: { ready: ReadyState }) {
  const id = ready.concertId;
  const [tab, setTab] = useState<ConcertTab>(ready.initialTab);
  const [pendingSection, setPendingSection] = useState<ConcertSection | null>(ready.initialSection);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const concert = useQuery({ queryKey: ["appConcert", id], queryFn: ({ signal }) => getPublicConcert(id, "", signal) });
  const artist = useQuery({
    queryKey: ["appConcertArtist", id], enabled: !!concert.data && tab === "artistDetail",
    queryFn: async ({ signal }) => ({
      artist: await getPublicConcert(id, "artist", signal),
      cultures: await getPublicConcert(id, "cultures", signal),
    }),
  });
  const detail = useQuery({
    queryKey: ["appConcertDetail", id], enabled: !!concert.data && tab === "concertInfo",
    queryFn: async ({ signal }) => {
      const [schedules, information, merchandise] = await Promise.all([
        getPublicConcert(id, "schedule", signal), getPublicConcert(id, "info", signal), getPublicConcert(id, "mds", signal),
      ]);
      return { schedules, information, merchandise };
    },
  });
  const setlists = useQuery({
    queryKey: ["appConcertSetlists", id], enabled: !!concert.data && tab === "setlist",
    queryFn: ({ signal }) => getPublicConcert(id, "setlists", signal),
  });
  useEffect(() => {
    if (concert.data?.title) setConcertHeader(concert.data.title);
  }, [concert.data?.title]);
  useEffect(() => {
    if (!pendingSection || !anchor) return;
    const frame = requestAnimationFrame(() => {
      anchor.scrollIntoView({ block: "start" });
      setPendingSection(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [anchor, pendingSection]);

  if (concert.isError) return <Retry retry={() => void concert.refetch()} />;
  if (!concert.data) return <p role="status" className="p-20">공연 정보를 불러오는 중이에요.</p>;
  const { title, poster, venue, startDate, endDate, introduction } = concert.data;
  const refFor = (section: ConcertSection) => pendingSection === section ? setAnchor : undefined;
  return (
    <article className="mx-auto min-h-screen max-w-md bg-grayScaleBlack100 text-white">
      <div className="space-y-12 p-20">
        {poster && <img src={getImageSrc(poster)} alt="" className="w-full max-h-80 rounded-xl object-contain" />}
        <h1 className="text-xl font-semibold">{title}</h1>
        <p>{formatDateRange(startDate, endDate)}</p><p>{venue}</p>
      </div>
      <nav aria-label="공연 상세 항목" className="sticky top-0 z-10 flex bg-grayScaleBlack100">
        {concertTabs.map((value, index) => <button key={value} type="button" aria-pressed={tab === value}
          className="flex-1 p-8 text-sm aria-pressed:font-bold" onClick={() => {
            setPendingSection(null);
            setTab(value);
          }}>{labels[index]}</button>)}
      </nav>
      <div className="space-y-16 p-20">
        {tab === "artistDetail" && (artist.isError ? <Retry retry={() => void artist.refetch()} /> :
          <><p>{introduction}</p><p>{artist.data?.artist?.detail}</p>
            {artist.data?.cultures.map(item => <section key={item.id}><h2>{item.title}</h2><p>{item.content}</p></section>)}</>)}
        {tab === "concertInfo" && (detail.isError ? <Retry retry={() => void detail.refetch()} /> :
          !detail.data ? <p role="status">콘서트 상세를 불러오는 중이에요.</p> : <>
            <section className="scroll-mt-48" ref={refFor("schedule")}><h2>공연 일정</h2>
              {detail.data.schedules.length ? detail.data.schedules.map(s =>
                <p key={s.id}>{s.category} · {s.scheduledAt}</p>) : <p>등록된 일정이 없어요.</p>}
            </section>
            <section className="scroll-mt-48" ref={refFor("concertInfo")}><h2>공연 정보</h2>
              {detail.data.information.map(v => <div key={v.id}><h3>{v.category}</h3><p>{v.content}</p></div>)}
            </section>
            <section className="scroll-mt-48" ref={refFor("merchandise")}><h2>MD</h2>
              {detail.data.merchandise.map(v => <p key={v.id}>{v.name} · {v.price}</p>)}
            </section>
          </>)}
        {tab === "setlist" && (setlists.isError ? <Retry retry={() => void setlists.refetch()} /> :
          setlists.data?.map(v => <p key={v.id}>{v.title}</p>))}
        {tab === "community" && <p>댓글은 이번 읽기 전용 미리보기에서 제공하지 않아요.</p>}
      </div>
    </article>
  );
}

export function AppConcertPreview({ id }: { id: number }) {
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState<ReadyState | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    // Only the local, in-process handshake is timed here, not network API calls.
    const timeout = window.setTimeout(() => { active = false; setFailed(true); }, 3000);
    void requestConcertReady(id).then(value => {
      if (active) setReady(value);
    }, () => {
      if (active) setFailed(true);
    }).finally(() => window.clearTimeout(timeout));
    return () => { active = false; window.clearTimeout(timeout); };
  }, [id, attempt]);
  if (failed) return <Retry retry={() => { setFailed(false); setAttempt(n => n + 1); }} />;
  if (!ready) return <p role="status" className="p-20">앱과 연결하는 중이에요.</p>;
  return <QueryClientProvider client={queries}><AppConcertBody key={id} ready={ready} /></QueryClientProvider>;
}
