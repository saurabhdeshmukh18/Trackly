import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TaskPriority } from "@/lib/types";

const STYLES: Record<TaskPriority, string> = {
  low: "text-slate-500",
  medium: "text-blue-500",
  high: "text-amber-500",
  urgent: "text-red-500",
};

const LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export function PriorityFlag({
  priority,
  showLabel = false,
}: {
  priority: TaskPriority;
  showLabel?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1", STYLES[priority])}>
      <Flag className="h-3 w-3 fill-current" />
      {showLabel && <span className="text-xs">{LABELS[priority]}</span>}
    </span>
  );
}
