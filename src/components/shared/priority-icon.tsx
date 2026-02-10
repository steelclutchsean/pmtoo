"use client";

import { AlertTriangle, ArrowUp, Minus, ArrowDown, Circle } from "lucide-react";
import { Priority } from "@/generated/prisma/enums";
import { PRIORITY_CONFIG } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface PriorityIconProps {
  priority: Priority;
  className?: string;
  showLabel?: boolean;
}

export function PriorityIcon({ priority, className, showLabel }: PriorityIconProps) {
  const config = PRIORITY_CONFIG[priority];
  const Icon = getIcon(priority);

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Icon className="h-3.5 w-3.5" style={{ color: config.color }} />
      {showLabel && (
        <span className="text-xs" style={{ color: config.color }}>
          {config.label}
        </span>
      )}
    </span>
  );
}

function getIcon(priority: Priority) {
  switch (priority) {
    case Priority.URGENT:
      return AlertTriangle;
    case Priority.HIGH:
      return ArrowUp;
    case Priority.MEDIUM:
      return Minus;
    case Priority.LOW:
      return ArrowDown;
    case Priority.NONE:
    default:
      return Circle;
  }
}
