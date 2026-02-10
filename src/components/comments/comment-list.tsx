"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CommentForm } from "@/components/comments/comment-form";
import { formatRelativeDate } from "@/lib/utils";
import { MessageSquare } from "lucide-react";

interface CommentListProps {
  issueId: string;
}

interface CommentItemProps {
  comment: {
    id: string;
    body: string;
    createdAt: Date;
    author: {
      id: string;
      name: string | null;
      email: string;
      image: string | null;
    };
    replies?: CommentItemProps["comment"][];
  };
  issueId: string;
  depth?: number;
}

function CommentItem({ comment, issueId, depth = 0 }: CommentItemProps) {
  const [showReply, setShowReply] = useState(false);

  return (
    <div className={depth > 0 ? "ml-8 border-l-2 border-border pl-4" : ""}>
      <div className="flex gap-3 py-3">
        <Avatar className="h-7 w-7 shrink-0">
          <AvatarImage src={comment.author.image ?? undefined} alt={comment.author.name ?? ""} />
          <AvatarFallback className="text-[10px]">
            {comment.author.name?.charAt(0)?.toUpperCase() ?? "?"}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">
              {comment.author.name ?? comment.author.email}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatRelativeDate(new Date(comment.createdAt))}
            </span>
          </div>
          <p className="mt-1 text-sm text-foreground whitespace-pre-wrap">
            {comment.body}
          </p>
          {depth < 2 && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 h-6 px-2 text-xs text-muted-foreground"
              onClick={() => setShowReply(!showReply)}
            >
              Reply
            </Button>
          )}
          {showReply && (
            <div className="mt-2">
              <CommentForm
                issueId={issueId}
                parentId={comment.id}
                placeholder="Write a reply..."
                autoFocus
                onSuccess={() => setShowReply(false)}
                onCancel={() => setShowReply(false)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Replies */}
      {comment.replies?.map((reply) => (
        <CommentItem
          key={reply.id}
          comment={reply}
          issueId={issueId}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}

export function CommentList({ issueId }: CommentListProps) {
  const params = useParams<{ workspaceSlug: string }>();

  const { data: comments, isLoading } = trpc.comment.list.useQuery({
    workspaceSlug: params.workspaceSlug,
    issueId,
  });

  if (isLoading) {
    return (
      <div className="space-y-4 py-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="h-7 w-7 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!comments || comments.length === 0) {
    return (
      <div className="flex flex-col items-center py-8 text-center text-muted-foreground">
        <MessageSquare className="h-8 w-8 mb-2" />
        <p className="text-sm">No comments yet</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment as CommentItemProps["comment"]}
          issueId={issueId}
        />
      ))}
    </div>
  );
}
