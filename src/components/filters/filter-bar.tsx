"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFilterStore } from "@/stores/filters.store";
import { PRIORITY_CONFIG } from "@/lib/constants";
import { Priority } from "@/generated/prisma/enums";

interface FilterBarProps {
  statuses?: { id: string; name: string; color: string }[];
  members?: { id: string; name: string | null }[];
  onAddFilter?: (type: string) => void;
}

export function FilterBar({ statuses, members }: FilterBarProps) {
  const filters = useFilterStore();

  if (!filters.hasActiveFilters()) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
      <span className="text-xs text-muted-foreground">Filters:</span>

      {filters.statuses.map((statusId) => {
        const status = statuses?.find((s) => s.id === statusId);
        return (
          <Badge key={statusId} variant="secondary" className="gap-1">
            <div
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: status?.color }}
            />
            {status?.name ?? statusId}
            <button
              onClick={() =>
                filters.setStatuses(
                  filters.statuses.filter((s) => s !== statusId)
                )
              }
              className="ml-0.5 rounded-full hover:bg-muted-foreground/20"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        );
      })}

      {filters.priorities.map((priority) => (
        <Badge key={priority} variant="secondary" className="gap-1">
          {PRIORITY_CONFIG[priority].label}
          <button
            onClick={() =>
              filters.setPriorities(
                filters.priorities.filter((p) => p !== priority)
              )
            }
            className="ml-0.5 rounded-full hover:bg-muted-foreground/20"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      {filters.assigneeIds.map((id) => {
        const member = members?.find((m) => m.id === id);
        return (
          <Badge key={id} variant="secondary" className="gap-1">
            {member?.name ?? "Unassigned"}
            <button
              onClick={() =>
                filters.setAssigneeIds(
                  filters.assigneeIds.filter((a) => a !== id)
                )
              }
              className="ml-0.5 rounded-full hover:bg-muted-foreground/20"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        );
      })}

      {filters.search && (
        <Badge variant="secondary" className="gap-1">
          Search: {filters.search}
          <button
            onClick={() => filters.setSearch("")}
            className="ml-0.5 rounded-full hover:bg-muted-foreground/20"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      )}

      <Button
        variant="ghost"
        size="sm"
        className="h-6 text-xs text-muted-foreground"
        onClick={filters.clearAll}
      >
        Clear all
      </Button>
    </div>
  );
}
