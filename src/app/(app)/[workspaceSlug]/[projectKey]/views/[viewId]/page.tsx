"use client";

import { useParams, useRouter } from "next/navigation";
import { trpc } from "@/trpc/client";
import { Priority } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { IssueRow } from "@/components/issues/issue-row";
import { EmptyState } from "@/components/shared/empty-state";
import { IssueListSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import { ArrowLeft, Eye } from "lucide-react";

export default function ViewDetailPage() {
  const params = useParams<{
    workspaceSlug: string;
    projectKey: string;
    viewId: string;
  }>();
  const router = useRouter();

  const { data: view, isLoading: viewLoading } = trpc.view.getById.useQuery({
    workspaceSlug: params.workspaceSlug,
    viewId: params.viewId,
  });

  // Extract filters from the saved view
  const filters = (view?.filters as Record<string, unknown>) ?? {};

  const {
    data: issueData,
    isLoading: issuesLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = trpc.issue.list.useInfiniteQuery(
    {
      workspaceSlug: params.workspaceSlug,
      projectKey: params.projectKey,
      limit: 50,
      ...(filters.statuses ? { statuses: filters.statuses as string[] } : {}),
      ...(filters.priorities ? { priorities: filters.priorities as Priority[] } : {}),
      ...(filters.assigneeIds ? { assigneeIds: filters.assigneeIds as string[] } : {}),
      ...(filters.labelIds ? { labelIds: filters.labelIds as string[] } : {}),
    },
    {
      enabled: !!view,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    }
  );

  const issues = issueData?.pages.flatMap((page) => page.issues) ?? [];

  if (viewLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <IssueListSkeleton />
      </div>
    );
  }

  if (!view) {
    return (
      <EmptyState
        icon={<Eye className="h-12 w-12" />}
        title="View not found"
        action={
          <Button variant="outline" onClick={() => router.back()}>
            Go Back
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">{view.name}</h1>
            <Badge variant="outline" className="text-xs">
              {view.viewType}
            </Badge>
          </div>
          {view.description && (
            <p className="text-sm text-muted-foreground">{view.description}</p>
          )}
        </div>
      </div>

      {/* Active Filters */}
      {Object.keys(filters).length > 0 && (
        <div className="flex items-center gap-2 border-b border-border px-4 py-2 bg-muted/30">
          <span className="text-xs text-muted-foreground">Filters:</span>
          {Object.entries(filters).map(([key, value]) => {
            if (!value || (Array.isArray(value) && value.length === 0))
              return null;
            return (
              <Badge key={key} variant="secondary" className="text-xs">
                {key}: {Array.isArray(value) ? value.length : String(value)}
              </Badge>
            );
          })}
        </div>
      )}

      {/* Issue List */}
      <div className="flex-1 overflow-auto">
        {issuesLoading ? (
          <IssueListSkeleton />
        ) : issues.length === 0 ? (
          <EmptyState
            icon={<Eye className="h-12 w-12" />}
            title="No issues match this view"
            description="Try adjusting the view filters."
          />
        ) : (
          <>
            {issues.map((issue) => (
              <IssueRow key={issue.id} issue={issue} />
            ))}

            {hasNextPage && (
              <div className="flex justify-center py-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                >
                  {isFetchingNextPage ? "Loading..." : "Load More"}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
