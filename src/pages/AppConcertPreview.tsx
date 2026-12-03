import { useEffect, useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { getPublicConcert } from "../entities/concert/api/getPublicConcert";
import ConcertDetailHeader from "../entities/concert/ui/ConcertDetailHeader";
import {
  concertTabs,
  requestConcertReady,
  setConcertHeader,
  type ConcertTab,
  type ReadyState,
  type ConcertSection,
} from "../shared/lib/webview/concertBridge";
import ArtistTabPanel from "../entities/concert/ui/ArtistTabPanel";
import ConcertDetailSections, {
  type ConcertDetailSectionsProps,
} from "../entities/concert/ui/ConcertDetailSections";
import ConcertDetailTabs from "../entities/concert/ui/ConcertDetailTabs";
import { ConcertDetailReadOnly } from "../entities/concert/ui/ConcertDetailReadOnly";
import EmptyConcertInfoTabPanel from "../entities/concert/ui/EmptyConcertInfoTabPanel";
import SetlistTabPanel from "../entities/concert/ui/SetlistTabPanel";
import { ConcertStatus } from "../entities/concert/types";
import AlarmIcon from "../shared/assets/AlarmIcon.svg";
import ConcertMoreBtn from "../shared/ui/ConcertMoreButton/ConcertMoreButton";
import {
  getConcertDisplayTitle,
  getConcertDisplayVenue,
} from "../shared/utils/concertDisplay";
import { formatDateRange } from "../shared/utils/formatDateRange";

const queries = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
const focusTargets: Record<
  ConcertSection,
  ConcertDetailSectionsProps["focusTarget"]
> = {
  schedule: "schedule",
  concertInfo: "concertDetail",
  merchandise: "md",
};

function Retry({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="p-20">
      공연 정보를 불러오지 못했어요.{" "}
      <button type="button" onClick={retry}>
        다시 시도
      </button>
    </div>
  );
}

function AppConcertBody({ ready }: { ready: ReadyState }) {
  const id = ready.concertId;
  const [tab, setTab] = useState<ConcertTab>(ready.initialTab);
  const [pendingSection, setPendingSection] = useState<ConcertSection | null>(
    ready.initialSection,
  );
  const concert = useQuery({
    queryKey: ["appConcert", id],
    queryFn: ({ signal }) => getPublicConcert(id, "", signal),
  });
  const artist = useQuery({
    queryKey: ["appConcertArtist", id],
    enabled: !!concert.data && tab === "artistDetail",
    queryFn: async ({ signal }) => ({
      artist: await getPublicConcert(id, "artist", signal),
      cultures: await getPublicConcert(id, "cultures", signal),
    }),
  });
  const detail = useQuery({
    queryKey: ["appConcertDetail", id],
    enabled: !!concert.data && tab === "concertInfo",
    queryFn: async ({ signal }) => {
      const [schedules, information, merchandise] = await Promise.all([
        getPublicConcert(id, "schedule", signal),
        getPublicConcert(id, "info", signal),
        getPublicConcert(id, "mds", signal),
      ]);
      return { schedules, information, merchandise };
    },
  });
  const setlists = useQuery({
    queryKey: ["appConcertSetlists", id],
    enabled: !!concert.data && tab === "setlist",
    queryFn: ({ signal }) => getPublicConcert(id, "setlists", signal),
  });
  const title = concert.data ? getConcertDisplayTitle(concert.data) : "";
  useEffect(() => {
    if (title) setConcertHeader(title);
  }, [title]);
  if (concert.isError) return <Retry retry={() => void concert.refetch()} />;
  if (!concert.data)
    return (
      <p role="status" className="p-20">
        공연 정보를 불러오는 중이에요.
      </p>
    );
  const {
    poster,
    introduction,
    artist: artistName,
    label,
    startDate,
    endDate,
    status,
    ticketUrl,
  } = concert.data;
  const artistInfo = artist.data?.artist;
  const cultures = artist.data?.cultures ?? [];
  const {
    schedules = [],
    information = [],
    merchandise = [],
  } = detail.data ?? {};

  return (
    <article className="mx-auto min-h-screen w-full max-w-md bg-grayScaleBlack100">
      <ConcertDetailHeader
        imageUrl={poster}
        title={title}
        date={formatDateRange(startDate, endDate)}
        venue={getConcertDisplayVenue(concert.data)}
        artist={artistName}
        label={label}
      >
        {status !== ConcertStatus.CANCELED &&
          status !== ConcertStatus.COMPLETED && (
            <ConcertMoreBtn
              label="소식 받기"
              icon={AlarmIcon}
              iconPosition="left"
              right={16}
              top={0}
              disabled
            />
          )}
      </ConcertDetailHeader>
      <ConcertDetailTabs
        value={String(concertTabs.indexOf(tab) + 1)}
        stickyTop={0}
        onChange={(_, value) => {
          const selectedTab = concertTabs[Number(value) - 1];
          if (!selectedTab) return;

          setPendingSection(null);
          setTab(selectedTab);
        }}
        artist={
          artist.isError ? (
            <Retry retry={() => void artist.refetch()} />
          ) : artist.isLoading ? (
            <p role="status" className="p-20">
              아티스트 상세를 불러오는 중이에요.
            </p>
          ) : !artistInfo && cultures.length === 0 ? (
            <EmptyConcertInfoTabPanel text="아티스트 상세가 없어요" />
          ) : (
            <ArtistTabPanel
              introduction={introduction}
              concertId={id}
              artist={artistInfo?.artist || ""}
              debutDate={artistInfo?.debutDate || ""}
              category={artistInfo?.category || ""}
              detail={artistInfo?.detail || ""}
              instagramUrl={artistInfo?.instagramUrl || ""}
              twitterUrl={artistInfo?.twitterUrl || ""}
              keywords={artistInfo?.keywords || []}
              imgUrl={artistInfo?.imgUrl || ""}
              concertCulture={cultures}
            />
          )
        }
        details={
          detail.isError ? (
            <Retry retry={() => void detail.refetch()} />
          ) : detail.isLoading ? (
            <p role="status" className="p-20">
              콘서트 상세를 불러오는 중이에요.
            </p>
          ) : !schedules.length &&
            !information.length &&
            !merchandise.length ? (
            <EmptyConcertInfoTabPanel text="콘서트 상세가 없어요" />
          ) : (
            <ConcertDetailSections
              ticketUrl={ticketUrl}
              schedules={schedules}
              concertRequiredInfo={information}
              mds={merchandise}
              focusTarget={pendingSection && focusTargets[pendingSection]}
            />
          )
        }
        setlists={
          setlists.isError ? (
            <Retry retry={() => void setlists.refetch()} />
          ) : setlists.isLoading ? (
            <p role="status" className="p-20">
              셋리스트를 불러오는 중이에요.
            </p>
          ) : setlists.data?.length ? (
            <SetlistTabPanel setlist={setlists.data} />
          ) : (
            <EmptyConcertInfoTabPanel text="셋리스트가 없어요" />
          )
        }
        comments={
          <EmptyConcertInfoTabPanel text="앱에서 댓글을 불러오는 기능을 연결 중이에요." />
        }
      />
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
    const timeout = window.setTimeout(() => {
      active = false;
      setFailed(true);
    }, 3000);
    void requestConcertReady(id)
      .then(
        (value) => {
          if (active) setReady(value);
        },
        () => {
          if (active) setFailed(true);
        },
      )
      .finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [id, attempt]);
  if (failed)
    return (
      <Retry
        retry={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }}
      />
    );
  if (!ready)
    return (
      <p role="status" className="p-20">
        앱과 연결하는 중이에요.
      </p>
    );
  return (
    <QueryClientProvider client={queries}>
      <ConcertDetailReadOnly.Provider value={true}>
        <AppConcertBody key={id} ready={ready} />
      </ConcertDetailReadOnly.Provider>
    </QueryClientProvider>
  );
}
