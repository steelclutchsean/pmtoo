"use client";

import { useState } from "react";
import { trpc } from "@/trpc/client";
import { useParams } from "next/navigation";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface IssueStatusSelectProps {
  issueId: string;
  currentStatusId: string;
  statuses: Array<{ id: string; name: string; color: string }>;
  onUpdate?: () => void;
  compact?: boolean;
}

export function IssueStatusSelect({
  issueId,
  currentStatusId,
  statuses,
  onUpdate,
  compact = false,
}: IssueStatusSelectProps) {
  const params = useParams<{ workspaceSlug: string }>();
  const utils = trpc.useUtils();
  const [value, setValue] = useState(currentStatusId);

  const updateMutation = trpc.issue.update.useMutation({
    onSuccess: () => {
      utils.issue.invalidate();
      onUpdate?.();
    },
  });

  const handleChange = (newStatusId: string) => {
    setValue(newStatusId);
    updateMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId,
      statusId: newStatusId,
    });
  };

  const currentStatus = statuses.find((s) => s.id === value);

  return (
    <Select value={value} onValueChange={handleChange}>
      <SelectTrigger
        className={cn(
          compact ? "h-7 w-auto gap-1.5 px-2 text-xs" : "w-[180px]"
        )}
      >
        <span className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: currentStatus?.color ?? "#94a3b8" }}
          />
          <span className="truncate">{currentStatus?.name ?? "Status"}</span>
        </span>
      </SelectTrigger>
      <SelectContent>
        {statuses.map((status) => (
          <SelectItem key={status.id} value={status.id}>
            <span className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: status.color }}
              />
              {status.name}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
