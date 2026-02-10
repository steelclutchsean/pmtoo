"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter, useParams } from "next/navigation";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { PriorityIcon } from "@/components/shared/priority-icon";
import { cn } from "@/lib/utils";
import type { Priority } from "@/generated/prisma/enums";

export interface KanbanCardData {
  id: string;
  number: number;
  title: string;
  priority: Priority;
  statusId: string;
  sortOrder: number;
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
}

interface KanbanCardProps {
  issue: KanbanCardData;
  isDragOverlay?: boolean;
}

export function KanbanCard({ issue, isDragOverlay = false }: KanbanCardProps) {
  const router = useRouter();
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const issueKey = `${issue.project.key}-${issue.number}`;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: issue.id,
    data: { issue },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleClick = (e: React.MouseEvent) => {
    // Only navigate if not dragging
    if (!isDragging) {
      router.push(
        `/${params.workspaceSlug}/${params.projectKey}/issues/${issueKey}`
      );
    }
  };

  return (
    <div
      ref={isDragOverlay ? undefined : setNodeRef}
      style={isDragOverlay ? undefined : style}
      {...(isDragOverlay ? {} : attributes)}
      {...(isDragOverlay ? {} : listeners)}
      onClick={handleClick}
      className={cn(
        "rounded-md border border-border bg-background p-3 shadow-sm cursor-grab active:cursor-grabbing hover:border-foreground/20 transition-colors",
        isDragging && "opacity-40",
        isDragOverlay && "shadow-lg rotate-2"
      )}
    >
      {/* Key + Priority */}
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          {issueKey}
        </span>
        <PriorityIcon priority={issue.priority} />
      </div>

      {/* Title */}
      <p className="text-sm font-medium leading-snug line-clamp-2">
        {issue.title}
      </p>

      {/* Footer */}
      <div className="mt-2 flex items-center justify-between">
        {/* Labels */}
        <div className="flex items-center gap-1">
          {issue.labels?.slice(0, 2).map(({ label }) => (
            <span
              key={label.id}
              className="inline-block h-1.5 w-6 rounded-full"
              style={{ backgroundColor: label.color }}
            />
          ))}
        </div>

        {/* Assignee */}
        {issue.assignee ? (
          <Avatar className="h-5 w-5">
            <AvatarImage
              src={issue.assignee.image ?? undefined}
              alt={issue.assignee.name ?? ""}
            />
            <AvatarFallback className="text-[9px]">
              {issue.assignee.name?.charAt(0)?.toUpperCase() ?? "?"}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="h-5 w-5" />
        )}
      </div>
    </div>
  );
}
