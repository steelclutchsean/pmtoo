"use client";

import { useRouter, useParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { PriorityIcon } from "@/components/shared/priority-icon";
import { cn } from "@/lib/utils";
import { formatRelativeDate } from "@/lib/utils";
import type { Priority } from "@/generated/prisma/enums";

interface IssueRowProps {
  issue: {
    id: string;
    number: number;
    title: string;
    priority: Priority;
    createdAt: Date;
    status: {
      id: string;
      name: string;
      color: string;
    };
    assignee?: {
      id: string;
      name: string | null;
      image: string | null;
    } | null;
    labels?: Array<{
      label: {
        id: string;
        name: string;
        color: string;
      };
    }>;
    project: {
      key: string;
    };
    _count?: {
      subIssues: number;
      comments: number;
    };
  };
}

export function IssueRow({ issue }: IssueRowProps) {
  const router = useRouter();
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const issueKey = `${issue.project.key}-${issue.number}`;

  const handleClick = () => {
    router.push(
      `/${params.workspaceSlug}/${params.projectKey}/issues/${issueKey}`
    );
  };

  return (
    <div
      onClick={handleClick}
      className="group flex items-center gap-3 border-b border-border px-4 py-2.5 cursor-pointer hover:bg-accent/50 transition-colors"
    >
      {/* Priority */}
      <PriorityIcon priority={issue.priority} />

      {/* Issue Key */}
      <span className="shrink-0 text-xs font-medium text-muted-foreground w-16">
        {issueKey}
      </span>

      {/* Status Badge */}
      <Badge
        variant="outline"
        className="shrink-0 gap-1.5 text-xs"
      >
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: issue.status.color }}
        />
        {issue.status.name}
      </Badge>

      {/* Title */}
      <span className="flex-1 truncate text-sm font-medium">
        {issue.title}
      </span>

      {/* Labels */}
      {issue.labels && issue.labels.length > 0 && (
        <div className="hidden sm:flex items-center gap-1">
          {issue.labels.slice(0, 2).map(({ label }) => (
            <Badge
              key={label.id}
              variant="outline"
              className="text-[10px] px-1.5 py-0"
              style={{ borderColor: label.color, color: label.color }}
            >
              {label.name}
            </Badge>
          ))}
          {issue.labels.length > 2 && (
            <span className="text-xs text-muted-foreground">
              +{issue.labels.length - 2}
            </span>
          )}
        </div>
      )}

      {/* Counts */}
      {issue._count && (issue._count.subIssues > 0 || issue._count.comments > 0) && (
        <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground">
          {issue._count.subIssues > 0 && (
            <span>{issue._count.subIssues} sub</span>
          )}
          {issue._count.comments > 0 && (
            <span>{issue._count.comments} comments</span>
          )}
        </div>
      )}

      {/* Assignee */}
      <div className="shrink-0">
        {issue.assignee ? (
          <Avatar className="h-6 w-6">
            <AvatarImage src={issue.assignee.image ?? undefined} alt={issue.assignee.name ?? ""} />
            <AvatarFallback className="text-[10px]">
              {issue.assignee.name?.charAt(0)?.toUpperCase() ?? "?"}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="h-6 w-6 rounded-full border border-dashed border-muted-foreground/30" />
        )}
      </div>

      {/* Date */}
      <span className="hidden lg:block shrink-0 text-xs text-muted-foreground w-16 text-right">
        {formatRelativeDate(new Date(issue.createdAt))}
      </span>
    </div>
  );
}
