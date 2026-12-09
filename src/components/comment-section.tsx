import Link from "next/link";
import { CommentDetails } from "@/components/comment-details";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import {
  createCommentAction,
  deleteCommentAction,
  updateCommentAction,
} from "@/lib/actions/comments";
import { timeAgo } from "@/lib/utils";

export type CommentNode = {
  id: string;
  body: string;
  authorId: string;
  authorName: string;
  createdAt: Date;
  replies: CommentNode[];
};

function CommentItem({
  comment,
  groupId,
  questionId,
  answerId,
  currentUserId,
  isAdmin,
  depth,
}: {
  comment: CommentNode;
  groupId: string;
  questionId: string;
  answerId?: string;
  currentUserId: string;
  isAdmin: boolean;
  depth: number;
}) {
  const isOwn = comment.authorId === currentUserId;
  // Cap per-level step so deep threads stay readable on narrow screens (parent divs already nest).
  const indent = depth >= 1 && depth <= 3 ? 16 : 0;
  return (
    <div data-testid="comment-item" data-comment-id={comment.id} data-comment-text={comment.body} style={indent ? { marginLeft: indent } : undefined}>
      <div className="border-b border-border py-2.5 last:border-b-0">
        <p className="whitespace-pre-wrap text-sm">{comment.body}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          <Link
            href={`/groups/${groupId}/members/${comment.authorId}`}
            className="font-medium text-foreground hover:underline"
          >
            {comment.authorName}
          </Link>{" "}
          · {timeAgo(comment.createdAt)}
        </p>
        <div className="mt-2 flex flex-wrap items-start gap-3">
          <CommentDetails summary="Reply" summaryTestId="comment-reply-toggle" action={createCommentAction}>
            <input type="hidden" name="questionId" value={questionId} />
            {answerId && <input type="hidden" name="answerId" value={answerId} />}
            <input type="hidden" name="parentId" value={comment.id} />
            <Textarea name="body" required rows={2} placeholder="Write a reply…" data-testid="comment-reply-body" className="w-72 max-w-full" />
            <Button type="submit" size="sm" className="w-fit" data-testid="comment-reply-submit">
              Post reply
            </Button>
          </CommentDetails>
          {isOwn && (
            <CommentDetails
              summary="Edit"
              summaryTestId="comment-edit-toggle"
              action={updateCommentAction.bind(null, comment.id)}
            >
              <Textarea key={comment.body} name="body" required rows={2} defaultValue={comment.body} data-testid="comment-edit-body" className="w-72 max-w-full" />
              <Button type="submit" size="sm" className="w-fit" data-testid="comment-edit-submit">
                Save comment
              </Button>
            </CommentDetails>
          )}
          {(isOwn || isAdmin) && (
            <form action={deleteCommentAction.bind(null, comment.id)}>
              <Button type="submit" variant="ghost" size="sm" className="h-5 px-1 text-xs text-red-600 hover:text-red-700" data-testid="delete-comment-btn">
                Delete
              </Button>
            </form>
          )}
        </div>
      </div>
      {comment.replies.length > 0 && (
        <div className="mt-1 flex flex-col border-l-2 border-pine/15 pl-3">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              groupId={groupId}
              questionId={questionId}
              answerId={answerId}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CommentSection({
  title,
  comments,
  groupId,
  questionId,
  answerId,
  currentUserId,
  isAdmin,
  testIdPrefix,
}: {
  title: string;
  comments: CommentNode[];
  groupId: string;
  questionId: string;
  answerId?: string;
  currentUserId: string;
  isAdmin: boolean;
  testIdPrefix: string;
}) {
  return (
    <section data-testid={`${testIdPrefix}-comments`} className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">
        {title} ({comments.reduce((n, c) => n + countAll(c), 0)})
      </h3>
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          groupId={groupId}
          questionId={questionId}
          answerId={answerId}
          currentUserId={currentUserId}
          isAdmin={isAdmin}
          depth={0}
        />
      ))}
      <form action={createCommentAction} className="flex flex-col gap-2">
        <input type="hidden" name="questionId" value={questionId} />
        {answerId && <input type="hidden" name="answerId" value={answerId} />}
        <Textarea
          name="body"
          required
          rows={2}
          placeholder={answerId ? "Comment on this answer…" : "Add a comment…"}
          data-testid={`${testIdPrefix}-comment-body`}
        />
        <Button type="submit" size="sm" variant="outline" className="w-fit" data-testid={`${testIdPrefix}-comment-submit`}>
          Post comment
        </Button>
      </form>
    </section>
  );
}

function countAll(node: CommentNode): number {
  return 1 + node.replies.reduce((n, r) => n + countAll(r), 0);
}
