"use client";

import { useState, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  DndContext,
  closestCorners,
  DragOverlay,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { trpc } from "@/trpc/client";
import { toast } from "@/components/ui/use-toast";
import { KanbanColumn } from "./kanban-column";
import { KanbanCard, type KanbanCardData } from "./kanban-card";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ColumnData {
  status: {
    id: string;
    name: string;
    color: string;
    position: number;
  };
  issues: KanbanCardData[];
}

interface KanbanBoardProps {
  columns: ColumnData[];
}

export function KanbanBoard({ columns: initialColumns }: KanbanBoardProps) {
  const params = useParams<{ workspaceSlug: string }>();
  const utils = trpc.useUtils();
  const [columns, setColumns] = useState(initialColumns);
  const [activeIssue, setActiveIssue] = useState<KanbanCardData | null>(null);

  // Update columns when initialColumns change (e.g., after refetch)
  // Only update if there's no active drag
  if (!activeIssue && initialColumns !== columns) {
    const initialStr = JSON.stringify(initialColumns.map((c) => c.issues.map((i) => i.id)));
    const currentStr = JSON.stringify(columns.map((c) => c.issues.map((i) => i.id)));
    if (initialStr !== currentStr) {
      setColumns(initialColumns);
    }
  }

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  const updateSortOrderMutation = trpc.issue.updateSortOrder.useMutation({
    onError: (error) => {
      toast({
        title: "Error moving issue",
        description: error.message,
        variant: "destructive",
      });
      // Revert on error
      setColumns(initialColumns);
    },
    onSuccess: () => {
      utils.issue.listForBoard.invalidate();
    },
  });

  const findColumn = useCallback(
    (issueId: string) => {
      for (const col of columns) {
        if (col.issues.some((i) => i.id === issueId)) {
          return col;
        }
      }
      return null;
    },
    [columns]
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const issue = active.data.current?.issue as KanbanCardData | undefined;
    if (issue) {
      setActiveIssue(issue);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Determine source and destination columns
    const sourceCol = findColumn(activeId);
    let destStatusId: string | null = null;

    if (overId.startsWith("column-")) {
      destStatusId = overId.replace("column-", "");
    } else {
      const destCol = findColumn(overId);
      if (destCol) destStatusId = destCol.status.id;
    }

    if (!sourceCol || !destStatusId || sourceCol.status.id === destStatusId) return;

    // Move issue to new column optimistically
    setColumns((prev) => {
      const newColumns = prev.map((col) => ({
        ...col,
        issues: [...col.issues],
      }));

      const srcIdx = newColumns.findIndex(
        (c) => c.status.id === sourceCol.status.id
      );
      const destIdx = newColumns.findIndex(
        (c) => c.status.id === destStatusId
      );

      if (srcIdx === -1 || destIdx === -1) return prev;

      const issueIdx = newColumns[srcIdx].issues.findIndex(
        (i) => i.id === activeId
      );
      if (issueIdx === -1) return prev;

      const [movedIssue] = newColumns[srcIdx].issues.splice(issueIdx, 1);
      movedIssue.statusId = destStatusId!;
      newColumns[destIdx].issues.push(movedIssue);

      return newColumns;
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveIssue(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Find which column the item is now in
    let targetStatusId: string | null = null;
    let targetColumn: ColumnData | null = null;

    for (const col of columns) {
      if (col.issues.some((i) => i.id === activeId)) {
        targetStatusId = col.status.id;
        targetColumn = col;
        break;
      }
    }

    if (!targetStatusId || !targetColumn) return;

    // Compute the sort order
    const issueIdx = targetColumn.issues.findIndex((i) => i.id === activeId);
    let newSortOrder: number;

    if (targetColumn.issues.length <= 1) {
      newSortOrder = 1000;
    } else if (issueIdx === 0) {
      newSortOrder = (targetColumn.issues[1]?.sortOrder ?? 1000) - 500;
    } else if (issueIdx === targetColumn.issues.length - 1) {
      newSortOrder =
        (targetColumn.issues[issueIdx - 1]?.sortOrder ?? 0) + 1000;
    } else {
      const before = targetColumn.issues[issueIdx - 1]?.sortOrder ?? 0;
      const after = targetColumn.issues[issueIdx + 1]?.sortOrder ?? before + 2000;
      newSortOrder = Math.round((before + after) / 2);
    }

    updateSortOrderMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId: activeId,
      statusId: targetStatusId,
      sortOrder: newSortOrder,
    });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto p-4 h-full">
        {columns.map((col) => (
          <KanbanColumn
            key={col.status.id}
            status={col.status}
            issues={col.issues}
          />
        ))}
      </div>

      <DragOverlay>
        {activeIssue ? (
          <KanbanCard issue={activeIssue} isDragOverlay />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
