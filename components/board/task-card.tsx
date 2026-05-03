"use client";

import Link from "next/link";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDays, MessageSquare } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TaskCheckbox } from "@/components/task/task-checkbox";
import { cn, formatDate, getInitials, isOverdue } from "@/lib/utils";
import type { TaskCard as TaskCardType } from "@/lib/data";
import { PriorityFlag } from "@/components/task/priority-flag";

export function TaskCard({
  task,
  projectId,
  dragOverlay,
}: {
  task: TaskCardType;
  projectId: string;
  dragOverlay?: boolean;
}) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } =
    useSortable({ id: task.id, disabled: dragOverlay });

  const style = dragOverlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  const overdue = isOverdue(task.due_date, task.status);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "group rounded-lg border border-border/60 bg-card p-3 shadow-sm transition-all hover:shadow-md",
        isDragging && !dragOverlay && "opacity-40",
        dragOverlay && "shadow-xl ring-2 ring-primary/20"
      )}
    >
      <div className="space-y-2">
        {task.labels.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {task.labels.slice(0, 3).map((l) => (
              <span
                key={l.id}
                className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                style={{ backgroundColor: l.color }}
              >
                {l.name}
              </span>
            ))}
          </div>
        )}
        <div className="flex items-start gap-2">
          <TaskCheckbox
            projectId={projectId}
            taskId={task.id}
            status={task.status}
            className="mt-0.5"
          />
          <Link
            href={`/projects/${projectId}/tasks/${task.id}`}
            scroll={false}
            className={cn(
              "flex-1 text-sm font-medium leading-snug text-foreground hover:text-primary transition-colors",
              task.status === "done" && "line-through text-muted-foreground"
            )}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {task.title}
          </Link>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground pl-6">
          <div className="flex items-center gap-2.5">
            <PriorityFlag priority={task.priority} />
            {task.due_date && (
              <span
                className={cn(
                  "inline-flex items-center gap-1",
                  overdue && "text-destructive font-medium"
                )}
              >
                <CalendarDays className="h-3 w-3" />
                {formatDate(task.due_date)}
              </span>
            )}
            {task.comment_count > 0 && (
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="h-3 w-3" />
                {task.comment_count}
              </span>
            )}
          </div>
          {task.assignee && (
            <Avatar className="h-5 w-5">
              <AvatarFallback className="bg-primary/10 text-[9px] font-semibold text-primary">
                {getInitials(task.assignee.full_name || task.assignee.email)}
              </AvatarFallback>
            </Avatar>
          )}
        </div>
      </div>
    </div>
  );
}
