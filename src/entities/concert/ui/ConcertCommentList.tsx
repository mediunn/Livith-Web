import type { ReactNode } from "react";
import { useInView } from "react-intersection-observer";
import EmptyConcertInfoTabPanel from "./EmptyConcertInfoTabPanel";

interface ConcertCommentListProps<Comment extends { id: number }> {
  totalCount?: number;
  comments: Comment[];
  renderComment: (comment: Comment) => ReactNode;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  emptyText: string;
}

export default function ConcertCommentList<Comment extends { id: number }>({
  totalCount,
  comments,
  renderComment,
  hasNextPage,
  onLoadMore,
  emptyText,
}: ConcertCommentListProps<Comment>) {
  const { ref } = useInView({
    onChange: (inView) => {
      if (inView && hasNextPage) onLoadMore?.();
    },
  });

  return (
    <>
      <div className="flex pt-24 px-16">
        <p className="text-grayScaleWhite text-Body1-sm font-semibold font-NotoSansKR">
          모든 댓글
        </p>
        <p className="pl-4 text-mainYellow30 text-Body1-sm font-semibold font-NotoSansKR">
          {totalCount ?? 0}
        </p>
      </div>
      {totalCount === 0 ? (
        <EmptyConcertInfoTabPanel text={emptyText} />
      ) : (
        <div className="px-16 py-20 flex flex-col gap-16">
          {comments.map((comment) => (
            <div key={comment.id}>{renderComment(comment)}</div>
          ))}
          {hasNextPage && <div ref={ref} className="h-10" />}
        </div>
      )}
    </>
  );
}
