"use client";

import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";
import { KanbanBoard } from "@/components/board/kanban-board";
import { BoardSkeleton } from "@/components/shared/loading-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { Columns3 } from "lucide-react";

export default function BoardPage() {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();

  const { data, isLoading, error } = trpc.issue.listForBoard.useQuery({
    workspaceSlug: params.workspaceSlug,
    projectKey: params.projectKey,
  });

  if (isLoading) {
    return <BoardSkeleton />;
  }

  if (error) {
    return (
      <EmptyState
        icon={<Columns3 className="h-12 w-12" />}
        title="Failed to load board"
        description={error.message}
      />
    );
  }

  if (!data || data.columns.length === 0) {
    return (
      <EmptyState
        icon={<Columns3 className="h-12 w-12" />}
        title="No statuses configured"
        description="Configure project statuses to use the board view."
      />
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h1 className="text-lg font-semibold">Board</h1>
        <span className="text-sm text-muted-foreground">
          {data.columns.reduce((sum, col) => sum + col.issues.length, 0)} issues
        </span>
      </div>
      <div className="flex-1 overflow-hidden">
        <KanbanBoard columns={data.columns} />
      </div>
    </div>
  );
}
