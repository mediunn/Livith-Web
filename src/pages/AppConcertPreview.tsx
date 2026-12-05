import { useEffect, useRef, useState, type RefObject } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import { getPublicConcert } from "../entities/concert/api/getPublicConcert";
import ConcertDetailHeader from "../entities/concert/ui/ConcertDetailHeader";
import {
  concertTabs,
  onConcertCommentCreated,
  onConcertInterestChanged,
  openConcertExternal,
  openConcertMd,
  openConcertSetlist,
  requestConcertCommentAction,
  requestConcertComments,
  requestConcertInterest,
  requestConcertReady,
  selectConcertTab,
  setConcertHeader,
  trackConcertClick,
  type ConcertTab,
  type ReadyState,
  type ConcertSection,
  type ConcertCommentCursor,
} from "../shared/lib/webview/concertBridge";
import ArtistTabPanel from "../entities/concert/ui/ArtistTabPanel";
import ConcertDetailSections, {
  type ConcertDetailSectionsProps,
} from "../entities/concert/ui/ConcertDetailSections";
import ConcertDetailTabs from "../entities/concert/ui/ConcertDetailTabs";
import { ConcertDetailReadOnly } from "../entities/concert/ui/ConcertDetailReadOnly";
import EmptyConcertInfoTabPanel from "../entities/concert/ui/EmptyConcertInfoTabPanel";
import ConcertCommentList from "../entities/concert/ui/ConcertCommentList";
import CommentCard from "../features/concert/ui/CommentCard";
import SetlistTabPanel from "../entities/concert/ui/SetlistTabPanel";
import { ConcertStatus } from "../entities/concert/types";
import AlarmIcon from "../shared/assets/AlarmIcon.svg";
import AlarmFillIcon from "../shared/assets/AlarmFillIcon.svg";
import ConcertMoreBtn from "../shared/ui/ConcertMoreButton/ConcertMoreButton";
import SmallReportBtn from "../shared/ui/SmallReportButton/SmallReportButton";
import {
  getConcertDisplayTitle,
  getConcertDisplayVenue,
} from "../shared/utils/concertDisplay";
import { formatDateRange } from "../shared/utils/formatDateRange";
import { MdGrid } from "../widgets/MdList";

const queries = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
const concertCommentsQueryKey = (concertId: number) =>
  ["appConcertComments", concertId] as const;
const focusTargets: Record<
  ConcertSection,
  ConcertDetailSectionsProps["focusTarget"]
> = {
  schedule: "schedule",
  concertInfo: "concertDetail",
  merchandise: "md",
};

function usePublicConcertSection<
  Section extends Exclude<Parameters<typeof getPublicConcert>[1], "">,
>(
  id: number,
  section: Section,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["appConcert", id, section],
    queryFn: ({ signal }) => getPublicConcert(id, section, signal),
    enabled,
  });
}

function canSetConcertInterest(status: ConcertStatus | undefined): boolean {
  return status === ConcertStatus.ONGOING || status === ConcertStatus.UPCOMING;
}

function Retry({
  retry,
  message = "공연 정보를 불러오지 못했어요.",
}: {
  retry: () => void;
  message?: string;
}) {
  return (
    <div role="alert" className="p-20">
      {message}{" "}
      <button type="button" onClick={retry}>
        다시 시도
      </button>
    </div>
  );
}

type PendingCommentAction = { needsRefresh: boolean };

function AppConcertBody({
  ready,
  pendingCommentAction,
}: {
  ready: ReadyState;
  pendingCommentAction: RefObject<PendingCommentAction | null>;
}) {
  const id = ready.concertId;
  const [tab, setTab] = useState<ConcertTab>(ready.initialTab);
  const [pendingSection, setPendingSection] = useState<ConcertSection | null>(
    ready.initialSection,
  );
  const [commentActionPending, setCommentActionPending] = useState(false);
  const [commentActionError, setCommentActionError] = useState(false);
  const concert = useQuery({
    queryKey: ["appConcert", id],
    queryFn: ({ signal }) => getPublicConcert(id, "", signal),
  });
  const showInterest = canSetConcertInterest(concert.data?.status);
  const interestQueryKey = ["appConcertInterest", id] as const;
  const interest = useQuery({
    queryKey: interestQueryKey,
    queryFn: () => requestConcertInterest("getInterest", id),
    enabled: showInterest,
  });
  const changeInterest = useMutation({
    mutationFn: (isInterested: boolean) =>
      requestConcertInterest(
        isInterested ? "removeInterest" : "addInterest",
        id,
      ),
    onSuccess: (isInterested) => {
      queries.setQueryData(interestQueryKey, isInterested);
    },
  });
  const showArtist = !!concert.data && tab === "artistDetail";
  const showDetails = !!concert.data && tab === "concertInfo";
  const artist = usePublicConcertSection(id, "artist", showArtist);
  const culture = usePublicConcertSection(id, "cultures", showArtist);
  const schedule = usePublicConcertSection(id, "schedule", showDetails);
  const requiredInfo = usePublicConcertSection(id, "info", showDetails);
  const md = usePublicConcertSection(id, "mds", showDetails);
  const setlists = useQuery({
    queryKey: ["appConcertSetlists", id],
    enabled: !!concert.data && tab === "setlist",
    queryFn: ({ signal }) => getPublicConcert(id, "setlists", signal),
  });
  const commentQueryKey = concertCommentsQueryKey(id);
  const comments = useInfiniteQuery({
    queryKey: commentQueryKey,
    enabled: !!concert.data && tab === "community",
    initialPageParam: null as ConcertCommentCursor | null,
    queryFn: ({ pageParam }) => requestConcertComments(id, pageParam),
    getNextPageParam: (lastPage, _pages, _lastCursor, previousCursors) => {
      const cursor = lastPage.cursor;
      if (
        cursor &&
        !previousCursors.some(
          (previous) =>
            previous?.id === cursor.id &&
            previous.createdAt === cursor.createdAt,
        )
      ) {
        return cursor;
      }
    },
  });
  const loadMoreComments = () =>
    void comments.fetchNextPage({ cancelRefetch: false });
  const commentActionsDisabled = comments.isFetching || commentActionPending;

  async function changeComment(commentId: number, isMine: boolean) {
    if (
      pendingCommentAction.current ||
      queries.isFetching({ queryKey: commentQueryKey })
    )
      return;

    const pending = { needsRefresh: false };
    pendingCommentAction.current = pending;
    setCommentActionError(false);
    setCommentActionPending(true);

    try {
      const action = isMine ? "deleteComment" : "reportComment";
      if (
        (await requestConcertCommentAction(action, id, commentId)) === "success"
      ) {
        pending.needsRefresh = true;
      }
    } catch {
      setCommentActionError(true);
    } finally {
      pendingCommentAction.current = null;
      setCommentActionPending(false);
      if (pending.needsRefresh) {
        await queries.invalidateQueries({ queryKey: commentQueryKey });
      }
    }
  }

  const commentCount = comments.data?.pages[0]?.totalCount;
  const title = concert.data ? getConcertDisplayTitle(concert.data) : "";
  useEffect(() => {
    if (title) setConcertHeader(title);
  }, [title]);
  useEffect(() => {
    if (concert.data && !concert.isError) selectConcertTab(tab);
  }, [concert.data, concert.isError, tab]);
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
    ticketUrl,
  } = concert.data;
  const artistInfo = artist.data;
  const cultures = culture.data ?? [];
  const schedules = schedule.data ?? [];
  const information = requiredInfo.data ?? [];
  const merchandise = md.data ?? [];
  const failedArtistQueries = [artist, culture].filter((query) => query.isError);
  const details = [schedule, requiredInfo, md];
  const failedDetailQueries = details.filter((query) => query.isError);
  const sectionContent = {
    schedule: schedules,
    concertInfo: information,
    merchandise,
  };
  const focusTarget =
    pendingSection && sectionContent[pendingSection].length
      ? focusTargets[pendingSection]
      : null;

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
        {showInterest && (
          <ConcertMoreBtn
            label={interest.data ? "소식 받는 중" : "소식 받기"}
            icon={interest.data ? AlarmFillIcon : AlarmIcon}
            iconPosition="left"
            right={16}
            top={0}
            disabled={interest.isFetching || changeInterest.isPending}
            onClick={() => {
              trackConcertClick("click_interest_concert_detail");
              if (interest.data === undefined) {
                void interest.refetch();
                return;
              }
              changeInterest.mutate(interest.data);
            }}
          />
        )}
      </ConcertDetailHeader>
      <ConcertDetailTabs
        value={String(concertTabs.indexOf(tab) + 1)}
        stickyTop={0}
        commentCount={commentCount}
        onArtistTabClick={() => trackConcertClick("click_artist_detail_segment")}
        onDetailTabClick={() => trackConcertClick("click_concert_detail_segment")}
        onSetlistTabClick={() => trackConcertClick("click_setlist_segment_detail")}
        onChange={(_, value) => {
          const selectedTab = concertTabs[Number(value) - 1];
          if (!selectedTab) return;

          setPendingSection(null);
          setTab(selectedTab);
        }}
        artist={
          artistInfo || cultures.length > 0 ? (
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
          ) : artist.isLoading || culture.isLoading ? (
            <p role="status" className="p-20">
              아티스트 상세를 불러오는 중이에요.
            </p>
          ) : failedArtistQueries.length > 0 ? (
            <Retry
              retry={() =>
                failedArtistQueries.forEach((query) => void query.refetch())
              }
            />
          ) : (
            <EmptyConcertInfoTabPanel text="아티스트 상세가 없어요" />
          )
        }
        details={
          schedules.length || information.length || merchandise.length ? (
            <ConcertDetailSections
              ticketUrl={ticketUrl}
              schedules={schedules}
              concertRequiredInfo={information}
              mds={merchandise}
              focusTarget={focusTarget}
              onOpenMd={() => openConcertMd(id)}
              onTicketClick={() =>
                openConcertExternal({
                  kind: "ticket",
                  url: ticketUrl,
                  canSetInterest: showInterest,
                })
              }
            />
          ) : details.some((query) => query.isLoading) ? (
            <p role="status" className="p-20">
              콘서트 상세를 불러오는 중이에요.
            </p>
          ) : failedDetailQueries.length > 0 ? (
            <Retry
              retry={() =>
                failedDetailQueries.forEach((query) => void query.refetch())
              }
            />
          ) : (
            <EmptyConcertInfoTabPanel text="콘서트 상세가 없어요" />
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
            <SetlistTabPanel
              setlist={setlists.data}
              onOpenSetlist={(setlist) => {
                trackConcertClick("click_setlist_cell");
                openConcertSetlist(id, setlist.id);
              }}
            />
          ) : (
            <EmptyConcertInfoTabPanel text="셋리스트가 없어요" />
          )
        }
        comments={
          comments.isError && !comments.data ? (
            <Retry
              message="댓글을 불러오지 못했어요."
              retry={() => void comments.refetch()}
            />
          ) : comments.isPending ? (
            <p role="status" className="p-20">
              댓글을 불러오는 중이에요.
            </p>
          ) : (
            <>
              <ConcertCommentList
                totalCount={commentCount}
                comments={
                  comments.data?.pages.flatMap((page) => page.data) ?? []
                }
                emptyText="아직 댓글이 없어요."
                hasNextPage={comments.hasNextPage}
                onLoadMore={
                  commentActionsDisabled || comments.isFetchNextPageError
                    ? undefined
                    : loadMoreComments
                }
                renderComment={(comment) => (
                  <CommentCard
                    nickname={comment.nickname}
                    content={comment.content}
                    action={
                      <SmallReportBtn
                        variant={comment.isMine ? "my" : "not"}
                        label={comment.isMine ? "삭제" : "신고"}
                        disabled={commentActionsDisabled}
                        onClick={() =>
                          void changeComment(comment.id, comment.isMine)
                        }
                      />
                    }
                  />
                )}
              />
              {commentActionError && (
                <p role="alert" className="p-20 text-grayScaleWhite">
                  앱에 댓글 요청을 전달하지 못했어요.
                </p>
              )}
              {comments.isFetchingNextPage && (
                <p role="status" className="p-20">
                  댓글을 더 불러오는 중이에요.
                </p>
              )}
              {comments.isFetchNextPageError && (
                <Retry
                  message="다음 댓글을 불러오지 못했어요."
                  retry={loadMoreComments}
                />
              )}
            </>
          )
        }
      />
    </article>
  );
}

function AppMdBody({ id }: { id: number }) {
  const concert = useQuery({
    queryKey: ["appConcert", id],
    queryFn: ({ signal }) => getPublicConcert(id, "", signal),
  });
  const md = usePublicConcertSection(id, "mds", true);

  useEffect(() => {
    setConcertHeader("MD 상세보기");
  }, []);

  if (concert.isError || md.isError) {
    return (
      <Retry
        message="MD 정보를 불러오지 못했어요."
        retry={() => {
          if (concert.isError) void concert.refetch();
          if (md.isError) void md.refetch();
        }}
      />
    );
  }
  if (!concert.data || !md.data) {
    return (
      <p role="status" className="p-20">
        MD 정보를 불러오는 중이에요.
      </p>
    );
  }
  const { ticketUrl } = concert.data;
  return (
    <div className="mx-auto min-h-screen w-full max-w-md bg-grayScaleBlack100 pb-90">
      <MdGrid
        mds={md.data}
        ticketUrl={ticketUrl}
        onTicketClick={() =>
          openConcertExternal({
            kind: "ticket",
            url: ticketUrl,
            canSetInterest: false,
          })
        }
      />
    </div>
  );
}

export function AppConcertPreview({ id, isMd = false }: { id: number; isMd?: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState<ReadyState | null>(null);
  const [failed, setFailed] = useState(false);
  const pendingCommentAction = useRef<PendingCommentAction | null>(null);
  useEffect(() => {
    let active = true;
    const queryKey = concertCommentsQueryKey(id);
    async function refreshComments() {
      if (queries.isFetching({ queryKey })) {
        await queries.refetchQueries({ queryKey }, { cancelRefetch: false });
      }
      if (!active) return;
      const pending = pendingCommentAction.current;
      if (pending) {
        pending.needsRefresh = true;
      } else {
        await queries.invalidateQueries({ queryKey });
      }
    }
    const stopListening = onConcertCommentCreated(
      id,
      () => void refreshComments(),
    );
    const stopListeningForInterest = onConcertInterestChanged(id, () => {
      void queries.invalidateQueries({ queryKey: ["appConcertInterest", id] });
    });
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
      stopListening();
      stopListeningForInterest();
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
        {isMd ? (
          <AppMdBody id={id} />
        ) : (
          <AppConcertBody
            key={id}
            ready={ready}
            pendingCommentAction={pendingCommentAction}
          />
        )}
      </ConcertDetailReadOnly.Provider>
    </QueryClientProvider>
  );
}
