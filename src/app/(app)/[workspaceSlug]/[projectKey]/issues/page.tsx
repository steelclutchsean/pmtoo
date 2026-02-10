"use client";

import { useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";
import { Priority } from "@/generated/prisma/enums";
import { PRIORITY_CONFIG, PRIORITY_ORDER } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { IssueRow } from "@/components/issues/issue-row";
import { CreateIssueDialog } from "@/components/issues/create-issue-dialog";
import { IssueListSkeleton } from "@/components/shared/loading-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { PriorityIcon } from "@/components/shared/priority-icon";
import { ListChecks, Plus } from "lucide-react";

export default function IssuesPage() {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const [createOpen, setCreateOpen] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("");

  const { data: project } = trpc.project.getByKey.useQuery({
    workspaceSlug: params.workspaceSlug,
    projectKey: params.projectKey,
  });

  const { data: members } = trpc.member.list.useQuery({
    workspaceSlug: params.workspaceSlug,
  });

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = trpc.issue.list.useInfiniteQuery(
    {
      workspaceSlug: params.workspaceSlug,
      projectKey: params.projectKey,
      limit: 50,
      ...(statusFilter && { statuses: [statusFilter] }),
      ...(priorityFilter && { priorities: [priorityFilter as Priority] }),
      ...(assigneeFilter && { assigneeIds: [assigneeFilter] }),
    },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    }
  );

  const issues = data?.pages.flatMap((page) => page.issues) ?? [];

  const clearFilters = useCallback(() => {
    setStatusFilter("");
    setPriorityFilter("");
    setAssigneeFilter("");
  }, []);

  const hasFilters = statusFilter || priorityFilter || assigneeFilter;

  if (isLoading) {
    return <IssueListSkeleton />;
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h1 className="text-lg font-semibold">Issues</h1>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          Create Issue
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-2 bg-muted/30">
        {/* Status Filter */}
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px] h-8 text-xs">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Statuses</SelectItem>
            {project?.statuses?.map((status) => (
              <SelectItem key={status.id} value={status.id}>
                <span className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: status.color }}
                  />
                  {status.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Priority Filter */}
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[140px] h-8 text-xs">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Priorities</SelectItem>
            {PRIORITY_ORDER.map((p) => (
              <SelectItem key={p} value={p}>
                <span className="flex items-center gap-2">
                  <PriorityIcon priority={p} />
                  {PRIORITY_CONFIG[p].label}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Assignee Filter */}
        <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
          <SelectTrigger className="w-[140px] h-8 text-xs">
            <SelectValue placeholder="Assignee" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Assignees</SelectItem>
            {members?.map((member) => (
              <SelectItem key={member.user.id} value={member.user.id}>
                {member.user.name ?? member.user.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            onClick={clearFilters}
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* Issue List */}
      <div className="flex-1 overflow-auto">
        {issues.length === 0 ? (
          <EmptyState
            icon={<ListChecks className="h-12 w-12" />}
            title="No issues found"
            description={
              hasFilters
                ? "Try adjusting your filters to find what you are looking for."
                : "Get started by creating your first issue."
            }
            action={
              !hasFilters ? (
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Create Issue
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {issues.map((issue) => (
              <IssueRow key={issue.id} issue={issue} />
            ))}

            {/* Load More */}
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

      {/* Create Issue Dialog */}
      <CreateIssueDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
