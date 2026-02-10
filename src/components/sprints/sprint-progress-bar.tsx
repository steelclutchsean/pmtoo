"use client";

import { cn } from "@/lib/utils";

interface SprintProgressBarProps {
  total: number;
  completed: number;
  inProgress: number;
  className?: string;
}

export function SprintProgressBar({
  total,
  completed,
  inProgress,
  className,
}: SprintProgressBarProps) {
  const completedPct = total > 0 ? (completed / total) * 100 : 0;
  const inProgressPct = total > 0 ? (inProgress / total) * 100 : 0;

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {completed} of {total} done
        </span>
        <span>{Math.round(completedPct)}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div className="flex h-full">
          <div
            className="bg-green-500 transition-all"
            style={{ width: `${completedPct}%` }}
          />
          <div
            className="bg-blue-500 transition-all"
            style={{ width: `${inProgressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
