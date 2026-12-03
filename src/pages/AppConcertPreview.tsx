import { useEffect, useRef, useState, type RefObject } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { getPublicConcert } from "../entities/concert/api/getPublicConcert";
import ConcertDetailHeader from "../entities/concert/ui/ConcertDetailHeader";
import {
  concertTabs,
  onConcertCommentCreated,
  requestConcertCommentAction,
  requestConcertComments,
  requestConcertReady,
  selectConcertTab,
  setConcertHeader,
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
import ConcertMoreBtn from "../shared/ui/ConcertMoreButton/ConcertMoreButton";
import SmallReportBtn from "../shared/ui/SmallReportButton/SmallReportButton";
import {
  getConcertDisplayTitle,
  getConcertDisplayVenue,
} from "../shared/utils/concertDisplay";
import { formatDateRange } from "../shared/utils/formatDateRange";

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
        commentCount={commentCount}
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

export function AppConcertPreview({ id }: { id: number }) {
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
        <AppConcertBody
          key={id}
          ready={ready}
          pendingCommentAction={pendingCommentAction}
        />
      </ConcertDetailReadOnly.Provider>
    </QueryClientProvider>
  );
}
