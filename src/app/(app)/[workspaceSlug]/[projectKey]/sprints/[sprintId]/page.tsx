"use client";

import { useParams, useRouter } from "next/navigation";
import { trpc } from "@/trpc/client";
import { toast } from "@/components/ui/use-toast";
import { SprintStatus, StatusCategory } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { PriorityIcon } from "@/components/shared/priority-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Calendar,
  Play,
  CheckCircle2,
  GitBranch,
} from "lucide-react";

const SPRINT_STATUS_COLORS: Record<string, string> = {
  [SprintStatus.PLANNED]: "bg-gray-100 text-gray-700 border-gray-200",
  [SprintStatus.ACTIVE]: "bg-blue-100 text-blue-700 border-blue-200",
  [SprintStatus.COMPLETED]: "bg-green-100 text-green-700 border-green-200",
};

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "--";
  const d = new Date(date);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function SprintDetailPage() {
  const params = useParams<{
    workspaceSlug: string;
    projectKey: string;
    sprintId: string;
  }>();
  const router = useRouter();
  const utils = trpc.useUtils();

  const { data: sprint, isLoading } = trpc.sprint.getById.useQuery({
    workspaceSlug: params.workspaceSlug,
    sprintId: params.sprintId,
  });

  const startMutation = trpc.sprint.start.useMutation({
    onSuccess: () => {
      toast({ title: "Sprint started" });
      utils.sprint.getById.invalidate();
      utils.sprint.list.invalidate();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const completeMutation = trpc.sprint.complete.useMutation({
    onSuccess: () => {
      toast({ title: "Sprint completed" });
      utils.sprint.getById.invalidate();
      utils.sprint.list.invalidate();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-2 w-full" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!sprint) {
    return (
      <EmptyState
        icon={<GitBranch className="h-12 w-12" />}
        title="Sprint not found"
        action={
          <Button variant="outline" onClick={() => router.back()}>
            Go Back
          </Button>
        }
      />
    );
  }

  // Group issues by status
  const statusGroups = new Map<
    string,
    { status: { id: string; name: string; color: string; category: string }; issues: typeof sprint.issues }
  >();
  sprint.issues.forEach((issue) => {
    const key = issue.status.id;
    if (!statusGroups.has(key)) {
      statusGroups.set(key, { status: issue.status, issues: [] });
    }
    statusGroups.get(key)!.issues.push(issue);
  });

  const totalIssues = sprint.issues.length;
  const completedIssues = sprint.issues.filter(
    (i) => i.status.category === StatusCategory.COMPLETED
  ).length;
  const inProgressIssues = sprint.issues.filter(
    (i) => i.status.category === StatusCategory.STARTED
  ).length;
  const percentage = totalIssues > 0 ? Math.round((completedIssues / totalIssues) * 100) : 0;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border px-4 py-4">
        <div className="flex items-center gap-3 mb-3">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-lg font-semibold">{sprint.name}</h1>
          <Badge
            variant="outline"
            className={cn("text-xs", SPRINT_STATUS_COLORS[sprint.status])}
          >
            {sprint.status}
          </Badge>
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(sprint.startDate)} - {formatDate(sprint.endDate)}
          </span>
          <span>
            {totalIssues} issue{totalIssues !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Progress Bar */}
        {totalIssues > 0 && (
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">
                {percentage}% complete
              </span>
              <span className="text-xs text-muted-foreground">
                {completedIssues}/{totalIssues}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div className="flex h-full">
                <div
                  className="bg-green-500 transition-all"
                  style={{ width: `${percentage}%` }}
                />
                {inProgressIssues > 0 && (
                  <div
                    className="bg-blue-500 transition-all"
                    style={{
                      width: `${Math.round((inProgressIssues / totalIssues) * 100)}%`,
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2">
          {sprint.status === SprintStatus.PLANNED && (
            <Button
              size="sm"
              onClick={() =>
                startMutation.mutate({
                  workspaceSlug: params.workspaceSlug,
                  sprintId: sprint.id,
                })
              }
              disabled={startMutation.isPending}
            >
              <Play className="mr-1.5 h-3.5 w-3.5" />
              {startMutation.isPending ? "Starting..." : "Start Sprint"}
            </Button>
          )}
          {sprint.status === SprintStatus.ACTIVE && (
            <Button
              size="sm"
              onClick={() =>
                completeMutation.mutate({
                  workspaceSlug: params.workspaceSlug,
                  sprintId: sprint.id,
                })
              }
              disabled={completeMutation.isPending}
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              {completeMutation.isPending
                ? "Completing..."
                : "Complete Sprint"}
            </Button>
          )}
        </div>
      </div>

      {/* Issue List grouped by status */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {sprint.issues.length === 0 ? (
          <EmptyState
            icon={<GitBranch className="h-12 w-12" />}
            title="No issues in this sprint"
            description="Add issues to this sprint from the issues page."
          />
        ) : (
          Array.from(statusGroups.entries()).map(([statusId, group]) => (
            <div key={statusId}>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: group.status.color }}
                />
                <span className="text-sm font-medium">{group.status.name}</span>
                <span className="text-xs text-muted-foreground">
                  {group.issues.length}
                </span>
              </div>
              <div className="rounded-md border border-border">
                {group.issues.map((issue) => {
                  const issueKey = `${sprint.project.key}-${issue.number}`;
                  return (
                    <div
                      key={issue.id}
                      className="flex items-center gap-3 border-b last:border-b-0 border-border px-4 py-2.5 cursor-pointer hover:bg-accent/50 transition-colors"
                      onClick={() =>
                        router.push(
                          `/${params.workspaceSlug}/${params.projectKey}/issues/${issueKey}`
                        )
                      }
                    >
                      <PriorityIcon priority={issue.priority} />
                      <span className="text-xs font-medium text-muted-foreground w-16 shrink-0">
                        {issueKey}
                      </span>
                      <span className="flex-1 truncate text-sm font-medium">
                        {issue.title}
                      </span>
                      {issue.assignee && (
                        <Avatar className="h-6 w-6">
                          <AvatarImage
                            src={issue.assignee.image ?? undefined}
                            alt={issue.assignee.name ?? ""}
                          />
                          <AvatarFallback className="text-[10px]">
                            {issue.assignee.name?.charAt(0)?.toUpperCase() ?? "?"}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
