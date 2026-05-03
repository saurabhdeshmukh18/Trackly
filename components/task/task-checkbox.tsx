"use client";

import { useTransition } from "react";
import { Circle, CheckCircle2 } from "lucide-react";
import { toggleTaskComplete } from "@/lib/actions/tasks";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/lib/types";

export function TaskCheckbox({
  projectId,
  taskId,
  status,
  className,
}: {
  projectId: string;
  taskId: string;
  status: TaskStatus;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();
  const isDone = status === "done";

  return (
    <button
      type="button"
      disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        startTransition(async () => {
          await toggleTaskComplete(projectId, taskId, status);
        });
      }}
      className={cn(
        "group/check shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20",
        pending && "opacity-50",
        className
      )}
      aria-label={isDone ? "Mark incomplete" : "Mark complete"}
    >
      {isDone ? (
        <CheckCircle2 className="h-[18px] w-[18px] text-emerald-500" />
      ) : (
        <Circle className="h-[18px] w-[18px] text-muted-foreground/40 group-hover/check:text-emerald-500/60 transition-colors" />
      )}
    </button>
  );
}
