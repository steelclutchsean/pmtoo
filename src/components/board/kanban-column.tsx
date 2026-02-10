"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { trpc } from "@/trpc/client";
import { toast } from "@/components/ui/use-toast";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { KanbanCard, type KanbanCardData } from "./kanban-card";
import { Plus } from "lucide-react";

interface KanbanColumnProps {
  status: {
    id: string;
    name: string;
    color: string;
  };
  issues: KanbanCardData[];
}

export function KanbanColumn({ status, issues }: KanbanColumnProps) {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const utils = trpc.useUtils();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddTitle, setQuickAddTitle] = useState("");

  const { setNodeRef, isOver } = useDroppable({
    id: `column-${status.id}`,
    data: { statusId: status.id },
  });

  const createMutation = trpc.issue.create.useMutation({
    onSuccess: () => {
      setQuickAddTitle("");
      setQuickAddOpen(false);
      utils.issue.listForBoard.invalidate();
      toast({ title: "Issue created" });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleQuickAdd = () => {
    if (!quickAddTitle.trim()) return;
    createMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      projectKey: params.projectKey,
      title: quickAddTitle.trim(),
      statusId: status.id,
      labelIds: [],
    });
  };

  const itemIds = issues.map((i) => i.id);

  return (
    <div
      className={cn(
        "flex w-72 flex-shrink-0 flex-col rounded-lg bg-muted/30",
        isOver && "bg-muted/60"
      )}
    >
      {/* Column Header */}
      <div
        className="rounded-t-lg border-t-2 px-3 py-2.5"
        style={{ borderTopColor: status.color }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: status.color }}
            />
            <span className="text-sm font-medium">{status.name}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {issues.length}
          </span>
        </div>
      </div>

      {/* Cards */}
      <div
        ref={setNodeRef}
        className="flex-1 space-y-2 overflow-y-auto p-2 min-h-[100px]"
      >
        <SortableContext
          items={itemIds}
          strategy={verticalListSortingStrategy}
        >
          {issues.map((issue) => (
            <KanbanCard key={issue.id} issue={issue} />
          ))}
        </SortableContext>
      </div>

      {/* Quick Add */}
      <div className="p-2">
        {quickAddOpen ? (
          <div className="space-y-1.5">
            <Input
              placeholder="Issue title"
              value={quickAddTitle}
              onChange={(e) => setQuickAddTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleQuickAdd();
                if (e.key === "Escape") {
                  setQuickAddOpen(false);
                  setQuickAddTitle("");
                }
              }}
              autoFocus
              className="h-8 text-sm"
            />
            <div className="flex gap-1">
              <button
                onClick={handleQuickAdd}
                disabled={!quickAddTitle.trim() || createMutation.isPending}
                className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {createMutation.isPending ? "..." : "Add"}
              </button>
              <button
                onClick={() => {
                  setQuickAddOpen(false);
                  setQuickAddTitle("");
                }}
                className="rounded px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setQuickAddOpen(true)}
            className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            Add issue
          </button>
        )}
      </div>
    </div>
  );
}
