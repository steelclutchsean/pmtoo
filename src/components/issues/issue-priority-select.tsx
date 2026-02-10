"use client";

import { useState } from "react";
import { trpc } from "@/trpc/client";
import { useParams } from "next/navigation";
import { Priority } from "@/generated/prisma/enums";
import { PRIORITY_CONFIG, PRIORITY_ORDER } from "@/lib/constants";
import { PriorityIcon } from "@/components/shared/priority-icon";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface IssuePrioritySelectProps {
  issueId: string;
  currentPriority: Priority;
  onUpdate?: () => void;
  compact?: boolean;
}

export function IssuePrioritySelect({
  issueId,
  currentPriority,
  onUpdate,
  compact = false,
}: IssuePrioritySelectProps) {
  const params = useParams<{ workspaceSlug: string }>();
  const utils = trpc.useUtils();
  const [value, setValue] = useState<Priority>(currentPriority);

  const updateMutation = trpc.issue.update.useMutation({
    onSuccess: () => {
      utils.issue.invalidate();
      onUpdate?.();
    },
  });

  const handleChange = (newPriority: string) => {
    const priority = newPriority as Priority;
    setValue(priority);
    updateMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId,
      priority,
    });
  };

  const config = PRIORITY_CONFIG[value];

  return (
    <Select value={value} onValueChange={handleChange}>
      <SelectTrigger
        className={cn(
          compact ? "h-7 w-auto gap-1.5 px-2 text-xs" : "w-[180px]"
        )}
      >
        <span className="flex items-center gap-2">
          <PriorityIcon priority={value} />
          <span className="truncate">{config.label}</span>
        </span>
      </SelectTrigger>
      <SelectContent>
        {PRIORITY_ORDER.map((priority) => {
          const pConfig = PRIORITY_CONFIG[priority];
          return (
            <SelectItem key={priority} value={priority}>
              <span className="flex items-center gap-2">
                <PriorityIcon priority={priority} />
                {pConfig.label}
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
