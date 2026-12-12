import Comment from "../../../features/concert/ui/Comment";
import ConcertCommentList from "./ConcertCommentList";

interface CommentTabPanelProps {
  comments: {
    id: number;
    userId: number;
    nickname: string;
    content: string;
    createdAt: string;
  }[];
  totalCount?: number;
  fetchNextPage: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  myUserId: number;
}

function CommentTabPanel({
  comments,
  totalCount,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  myUserId,
}: CommentTabPanelProps) {
  const accessToken = localStorage.getItem("accessToken") ?? "";

  return (
    <ConcertCommentList
      comments={comments}
      totalCount={totalCount}
      hasNextPage={hasNextPage}
      onLoadMore={isFetchingNextPage ? undefined : fetchNextPage}
      emptyText="첫 댓글을 달아보세요!"
      renderComment={(comment) => (
        <Comment
          id={comment.id}
          userId={comment.userId}
          nickname={comment.nickname}
          content={comment.content}
          myUserId={myUserId}
          accessToken={accessToken}
        />
      )}
    />
  );
}

export default CommentTabPanel;
