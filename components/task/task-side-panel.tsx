"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Trash2,
  User2,
  X,
  Flag,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CommentSection } from "./comment-section";
import { PriorityFlag } from "./priority-flag";
import { TaskCheckbox } from "./task-checkbox";
import { LabelPicker } from "./label-picker";
import { deleteTask, updateTaskField, updateTaskLabels } from "@/lib/actions/tasks";
import { cn, formatDate, getInitials, isOverdue } from "@/lib/utils";
import { useProjectContext } from "./project-context";
import type { Comment, Label, Profile, Task, TaskPriority, TaskStatus } from "@/lib/types";

type CommentWithAuthor = Comment & { author: Profile | null };

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Incomplete",
  in_progress: "Incomplete",
  done: "Complete",
};

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: "todo", label: "Incomplete" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Complete" },
];

export function TaskSidePanel({
  projectId,
  task,
  assignee,
  taskLabels,
  allLabels,
  comments,
}: {
  projectId: string;
  task: Task;
  assignee: Profile | null;
  taskLabels: Label[];
  allLabels: Label[];
  comments: CommentWithAuthor[];
}) {
  const router = useRouter();
  const ctx = useProjectContext();
  const members = ctx?.members ?? [];
  const labels = allLabels.length > 0 ? allLabels : ctx?.labels ?? [];

  function close() {
    router.back();
  }

  return (
    <div className="animate-slide-in-right flex h-full w-[480px] shrink-0 flex-col border-l bg-card">
      {/* Panel header */}
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <div className="flex items-center gap-2">
          <TaskCheckbox
            projectId={projectId}
            taskId={task.id}
            status={task.status}
          />
          <span className="text-xs font-medium text-muted-foreground">
            {task.status === "done" ? "Completed" : "Mark complete"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
            <a
              href={`/projects/${projectId}/tasks/${task.id}`}
              aria-label="Open full page"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={close}
            aria-label="Close panel"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Panel body */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="p-5 space-y-5">
          {/* Title — inline editable */}
          <InlineTitle projectId={projectId} task={task} />

          {/* Metadata fields — all inline editable */}
          <div className="space-y-3 text-sm">
            <InlineAssignee projectId={projectId} task={task} assignee={assignee} members={members} />
            <InlineDueDate projectId={projectId} task={task} />
            <InlinePriority projectId={projectId} task={task} />
            <InlineStatus projectId={projectId} task={task} />
            <InlineLabels projectId={projectId} task={task} taskLabels={taskLabels} allLabels={labels} />
          </div>

          <div className="border-t" />

          {/* Description — inline editable */}
          <InlineDescription projectId={projectId} task={task} />

          <div className="border-t" />

          {/* Comments */}
          <CommentSection projectId={projectId} taskId={task.id} comments={comments} />

          {/* Delete */}
          <div className="border-t pt-4">
            <form action={deleteTask}>
              <input type="hidden" name="taskId" value={task.id} />
              <input type="hidden" name="projectId" value={projectId} />
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete task
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Inline Title ─── */
function InlineTitle({ projectId, task }: { projectId: string; task: Task }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(task.title);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  function save() {
    setEditing(false);
    const trimmed = value.trim();
    if (!trimmed) {
      setValue(task.title);
      return;
    }
    if (trimmed !== task.title) {
      startTransition(() => void updateTaskField(projectId, task.id, "title", trimmed));
    }
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="w-full bg-transparent text-lg font-semibold leading-tight text-foreground outline-none ring-1 ring-primary/40 rounded px-1 py-0.5 -mx-1"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") { setValue(task.title); setEditing(false); }
        }}
        maxLength={200}
        disabled={pending}
      />
    );
  }

  return (
    <h2
      className="cursor-text text-lg font-semibold leading-tight text-foreground rounded px-1 py-0.5 -mx-1 transition-colors hover:bg-accent/60"
      onClick={() => setEditing(true)}
    >
      {task.title}
    </h2>
  );
}

/* ─── Inline Description ─── */
function InlineDescription({ projectId, task }: { projectId: string; task: Task }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(task.description ?? "");
  const [pending, startTransition] = useTransition();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing) {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }
  }, [editing]);

  function save() {
    setEditing(false);
    const trimmed = value.trim();
    if (trimmed !== (task.description ?? "").trim()) {
      startTransition(() => void updateTaskField(projectId, task.id, "description", trimmed || null));
    }
  }

  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Description
      </h3>
      {editing ? (
        <textarea
          ref={textareaRef}
          className="w-full min-h-[80px] resize-y rounded bg-transparent text-sm leading-relaxed text-foreground/80 outline-none ring-1 ring-primary/40 p-2"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Escape") { setValue(task.description ?? ""); setEditing(false); }
          }}
          maxLength={2000}
          disabled={pending}
        />
      ) : (
        <div
          className="cursor-text rounded p-2 -mx-2 transition-colors hover:bg-accent/60 min-h-[40px]"
          onClick={() => setEditing(true)}
        >
          {task.description ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">
              {task.description}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground italic">
              Click to add a description...
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Inline Assignee ─── */
function InlineAssignee({
  projectId,
  task,
  assignee,
  members,
}: {
  projectId: string;
  task: Task;
  assignee: Profile | null;
  members: Profile[];
}) {
  const [pending, startTransition] = useTransition();

  function handleChange(v: string) {
    const newVal = v === "__unassigned" ? null : v;
    startTransition(() => void updateTaskField(projectId, task.id, "assignee_id", newVal));
  }

  return (
    <MetaRow icon={User2} label="Assignee">
      <Select
        value={task.assignee_id ?? "__unassigned"}
        onValueChange={handleChange}
        disabled={pending}
      >
        <SelectTrigger className="h-auto border-0 bg-transparent p-0 shadow-none text-sm font-normal hover:bg-accent/60 rounded px-1.5 py-0.5 -mx-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:opacity-0 [&:hover>svg]:opacity-100 transition-colors">
          <SelectValue>
            {assignee ? (
              <span className="inline-flex items-center gap-2">
                <Avatar className="h-5 w-5">
                  <AvatarFallback className="bg-primary/10 text-[9px] font-semibold text-primary">
                    {getInitials(assignee.full_name || assignee.email)}
                  </AvatarFallback>
                </Avatar>
                <span>{assignee.full_name || assignee.email}</span>
              </span>
            ) : (
              <span className="text-muted-foreground">Unassigned</span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__unassigned">Unassigned</SelectItem>
          {members.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              {m.full_name || m.email}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </MetaRow>
  );
}

/* ─── Inline Due Date ─── */
function InlineDueDate({ projectId, task }: { projectId: string; task: Task }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.showPicker?.();
  }, [editing]);

  function handleChange(v: string) {
    setEditing(false);
    startTransition(() => void updateTaskField(projectId, task.id, "due_date", v || null));
  }

  return (
    <MetaRow icon={CalendarDays} label="Due date">
      {editing ? (
        <input
          ref={inputRef}
          type="date"
          className="bg-transparent text-sm outline-none ring-1 ring-primary/40 rounded px-1.5 py-0.5"
          defaultValue={task.due_date ?? ""}
          onBlur={(e) => handleChange(e.target.value)}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Escape") setEditing(false); }}
          disabled={pending}
        />
      ) : (
        <button
          type="button"
          className="rounded px-1.5 py-0.5 -mx-1.5 text-left transition-colors hover:bg-accent/60"
          onClick={() => setEditing(true)}
          disabled={pending}
        >
          {task.due_date ? (
            <span
              className={cn(
                "text-sm",
                isOverdue(task.due_date, task.status) && "text-destructive font-medium"
              )}
            >
              {formatDate(task.due_date)}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">Add due date</span>
          )}
        </button>
      )}
    </MetaRow>
  );
}

/* ─── Inline Priority ─── */
function InlinePriority({ projectId, task }: { projectId: string; task: Task }) {
  const [pending, startTransition] = useTransition();

  function handleChange(v: string) {
    startTransition(() => void updateTaskField(projectId, task.id, "priority", v));
  }

  return (
    <MetaRow icon={Flag} label="Priority">
      <Select value={task.priority} onValueChange={handleChange} disabled={pending}>
        <SelectTrigger className="h-auto border-0 bg-transparent p-0 shadow-none text-sm font-normal hover:bg-accent/60 rounded px-1.5 py-0.5 -mx-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:opacity-0 [&:hover>svg]:opacity-100 transition-colors">
          <SelectValue>
            <PriorityFlag priority={task.priority} showLabel />
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {PRIORITY_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              <PriorityFlag priority={opt.value} showLabel />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </MetaRow>
  );
}

/* ─── Inline Status ─── */
function InlineStatus({ projectId, task }: { projectId: string; task: Task }) {
  const [pending, startTransition] = useTransition();

  function handleChange(v: string) {
    startTransition(() => void updateTaskField(projectId, task.id, "status", v));
  }

  return (
    <MetaRow icon={CheckCircle2} label="Status">
      <Select value={task.status} onValueChange={handleChange} disabled={pending}>
        <SelectTrigger className="h-auto border-0 bg-transparent p-0 shadow-none text-sm font-normal hover:bg-accent/60 rounded px-1.5 py-0.5 -mx-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:opacity-0 [&:hover>svg]:opacity-100 transition-colors">
          <SelectValue>
            <span className="text-foreground">{STATUS_LABELS[task.status]}</span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </MetaRow>
  );
}

/* ─── Inline Labels ─── */
function InlineLabels({
  projectId,
  task,
  taskLabels,
  allLabels,
}: {
  projectId: string;
  task: Task;
  taskLabels: Label[];
  allLabels: Label[];
}) {
  const [selected, setSelected] = useState(taskLabels.map((l) => l.id));
  const [pending, startTransition] = useTransition();

  function handleChange(next: string[]) {
    setSelected(next);
    startTransition(() => void updateTaskLabels(projectId, task.id, next));
  }

  return (
    <MetaRow icon={Tag} label="Labels">
      <LabelPicker labels={allLabels} selected={selected} onChange={handleChange} />
    </MetaRow>
  );
}

/* ─── MetaRow layout ─── */
function MetaRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[120px_1fr] items-center gap-2">
      <dt className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}
