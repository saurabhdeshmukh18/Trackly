"use client";

import { useDroppable } from "@dnd-kit/core";
import { Plus } from "lucide-react";
import { CreateTaskButton } from "@/components/task/create-task-button";
import { TaskCard } from "./task-card";
import type { TaskCard as TaskCardType } from "@/lib/data";
import type { Label, Profile, TaskStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_DOT: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-blue-500",
  done: "bg-emerald-500",
};

export function BoardColumn({
  id,
  title,
  count,
  projectId,
  tasks,
  labels: _labels,
  members: _members,
}: {
  id: TaskStatus;
  title: string;
  count: number;
  projectId: string;
  tasks: TaskCardType[];
  labels: Label[];
  members: Profile[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-[300px] shrink-0 flex-col rounded-lg transition-colors",
        isOver && "bg-primary/5"
      )}
    >
      {/* Column header — clean Asana style */}
      <div className="flex items-center justify-between px-2 py-3">
        <div className="flex items-center gap-2 text-sm">
          <span className={cn("h-2.5 w-2.5 rounded-full", STATUS_DOT[id])} />
          <span className="font-semibold text-foreground">{title}</span>
          <span className="text-xs text-muted-foreground">
            {count}
          </span>
        </div>
        <CreateTaskButton
          projectId={projectId}
          defaultStatus={id}
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-muted-foreground hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" />
        </CreateTaskButton>
      </div>

      {/* Cards */}
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto scrollbar-thin px-0.5 pb-2">
        {tasks.length === 0 ? (
          <CreateTaskButton
            projectId={projectId}
            defaultStatus={id}
            variant="ghost"
            className="h-auto justify-start gap-1.5 rounded-lg border-2 border-dashed border-border/50 text-xs text-muted-foreground hover:border-border hover:bg-card py-4"
          >
            <Plus className="h-3.5 w-3.5" />
            Add task
          </CreateTaskButton>
        ) : (
          tasks.map((t) => <TaskCard key={t.id} task={t} projectId={projectId} />)
        )}
      </div>
    </div>
  );
}
