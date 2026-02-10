"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { CommentList } from "@/components/comments/comment-list";
import { CommentForm } from "@/components/comments/comment-form";
import { formatRelativeDate } from "@/lib/utils";
import { ActivityType } from "@/generated/prisma/enums";
import {
  CirclePlus,
  ArrowRightLeft,
  UserPlus,
  UserMinus,
  Tag,
  Calendar,
  GitBranch,
  MessageSquare,
  Pencil,
  AlertTriangle,
  Hash,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ACTIVITY_ICONS: Record<string, React.ElementType> = {
  [ActivityType.CREATED]: CirclePlus,
  [ActivityType.UPDATED]: Pencil,
  [ActivityType.STATUS_CHANGED]: ArrowRightLeft,
  [ActivityType.PRIORITY_CHANGED]: AlertTriangle,
  [ActivityType.ASSIGNED]: UserPlus,
  [ActivityType.UNASSIGNED]: UserMinus,
  [ActivityType.LABEL_ADDED]: Tag,
  [ActivityType.LABEL_REMOVED]: Tag,
  [ActivityType.SPRINT_CHANGED]: GitBranch,
  [ActivityType.COMMENT_ADDED]: MessageSquare,
  [ActivityType.RELATION_ADDED]: GitBranch,
  [ActivityType.RELATION_REMOVED]: GitBranch,
  [ActivityType.DUE_DATE_CHANGED]: Calendar,
  [ActivityType.ESTIMATE_CHANGED]: Hash,
};

function getActivityDescription(activity: {
  action: string;
  field?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  user: { name: string | null };
}): string {
  const name = activity.user.name ?? "Someone";
  switch (activity.action) {
    case ActivityType.CREATED:
      return `${name} created this issue`;
    case ActivityType.STATUS_CHANGED:
      return `${name} changed status from ${activity.oldValue ?? "none"} to ${activity.newValue ?? "none"}`;
    case ActivityType.PRIORITY_CHANGED:
      return `${name} changed priority from ${activity.oldValue ?? "none"} to ${activity.newValue ?? "none"}`;
    case ActivityType.ASSIGNED:
      return `${name} assigned this to ${activity.newValue ?? "someone"}`;
    case ActivityType.UNASSIGNED:
      return `${name} unassigned ${activity.oldValue ?? "someone"}`;
    case ActivityType.LABEL_ADDED:
      return `${name} added label ${activity.newValue ?? ""}`;
    case ActivityType.LABEL_REMOVED:
      return `${name} removed label ${activity.oldValue ?? ""}`;
    case ActivityType.SPRINT_CHANGED:
      return `${name} moved this to sprint ${activity.newValue ?? "backlog"}`;
    case ActivityType.COMMENT_ADDED:
      return `${name} added a comment`;
    case ActivityType.DUE_DATE_CHANGED:
      return `${name} changed due date`;
    case ActivityType.ESTIMATE_CHANGED:
      return `${name} changed estimate`;
    default:
      return `${name} updated this issue`;
  }
}

interface ActivityFeedProps {
  issueId: string;
}

function ActivityList({ issueId }: { issueId: string }) {
  const params = useParams<{ workspaceSlug: string }>();

  const { data, isLoading } = trpc.activity.listForIssue.useQuery({
    workspaceSlug: params.workspaceSlug,
    issueId,
  });

  if (isLoading) {
    return (
      <div className="space-y-3 py-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-6 w-6 rounded-full" />
            <Skeleton className="h-4 flex-1 max-w-xs" />
          </div>
        ))}
      </div>
    );
  }

  const activities = data?.activities ?? [];

  if (activities.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No activity yet
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {activities.map((activity) => {
        const Icon = ACTIVITY_ICONS[activity.action] ?? Pencil;
        return (
          <div
            key={activity.id}
            className="flex items-start gap-3 py-2"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted shrink-0">
              <Icon className="h-3 w-3 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">
                {getActivityDescription(activity)}
              </p>
              <p className="text-xs text-muted-foreground/70">
                {formatRelativeDate(new Date(activity.createdAt))}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AllTab({ issueId }: { issueId: string }) {
  const params = useParams<{ workspaceSlug: string }>();

  const { data: activityData } = trpc.activity.listForIssue.useQuery({
    workspaceSlug: params.workspaceSlug,
    issueId,
  });

  const { data: comments } = trpc.comment.list.useQuery({
    workspaceSlug: params.workspaceSlug,
    issueId,
  });

  type TimelineItem =
    | { type: "activity"; data: NonNullable<typeof activityData>["activities"][number] }
    | { type: "comment"; data: NonNullable<typeof comments>[number] };

  const timeline: TimelineItem[] = [];

  activityData?.activities?.forEach((a) => {
    // Skip comment_added activities since we show actual comments
    if (a.action !== ActivityType.COMMENT_ADDED) {
      timeline.push({ type: "activity", data: a });
    }
  });

  comments?.forEach((c) => {
    timeline.push({ type: "comment", data: c });
  });

  timeline.sort((a, b) => {
    const dateA = new Date(a.data.createdAt).getTime();
    const dateB = new Date(b.data.createdAt).getTime();
    return dateA - dateB;
  });

  if (timeline.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No activity yet
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {timeline.map((item) => {
        if (item.type === "activity") {
          const Icon = ACTIVITY_ICONS[item.data.action] ?? Pencil;
          return (
            <div key={`a-${item.data.id}`} className="flex items-start gap-3 py-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted shrink-0">
                <Icon className="h-3 w-3 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-muted-foreground">
                  {getActivityDescription(item.data)}
                </p>
                <p className="text-xs text-muted-foreground/70">
                  {formatRelativeDate(new Date(item.data.createdAt))}
                </p>
              </div>
            </div>
          );
        }

        const comment = item.data;
        return (
          <div key={`c-${comment.id}`} className="flex gap-3 py-3">
            <Avatar className="h-7 w-7 shrink-0">
              <AvatarImage
                src={comment.author.image ?? undefined}
                alt={comment.author.name ?? ""}
              />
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
              <p className="mt-1 text-sm whitespace-pre-wrap">{comment.body}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ActivityFeed({ issueId }: ActivityFeedProps) {
  return (
    <div>
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="comments">Comments</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>

        <TabsContent value="comments">
          <CommentList issueId={issueId} />
        </TabsContent>

        <TabsContent value="activity">
          <ActivityList issueId={issueId} />
        </TabsContent>

        <TabsContent value="all">
          <AllTab issueId={issueId} />
        </TabsContent>
      </Tabs>

      <div className="mt-4 border-t border-border pt-4">
        <CommentForm issueId={issueId} />
      </div>
    </div>
  );
}
