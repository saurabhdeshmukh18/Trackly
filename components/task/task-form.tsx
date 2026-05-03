"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label as UILabel } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LabelPicker } from "@/components/task/label-picker";
import { createTask, updateTask } from "@/lib/actions/tasks";
import type { Label as TaskLabel, Profile, Task, TaskPriority, TaskStatus } from "@/lib/types";
import { useProjectContext } from "@/components/task/project-context";

type Props = {
  projectId: string;
  mode: "create" | "edit";
  task?: Task | null;
  initialLabelIds?: string[];
  defaultStatus?: TaskStatus;
  onDone?: () => void;
  // Optional overrides if not used inside a ProjectContext provider.
  labels?: TaskLabel[];
  members?: Profile[];
};

export function TaskForm({
  projectId,
  mode,
  task,
  initialLabelIds,
  defaultStatus = "todo",
  onDone,
  labels: labelsProp,
  members: membersProp,
}: Props) {
  const ctx = useProjectContext();
  const labels = labelsProp ?? ctx?.labels ?? [];
  const members = membersProp ?? ctx?.members ?? [];

  const action =
    mode === "create"
      ? createTask.bind(null, projectId)
      : updateTask.bind(null, projectId, task!.id);
  const [state, formAction, pending] = useActionState(action, null);

  const [status, setStatus] = useState<TaskStatus>(task?.status ?? defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState<string>(task?.assignee_id ?? "");
  const [labelIds, setLabelIds] = useState<string[]>(initialLabelIds ?? []);
  const router = useRouter();

  useEffect(() => {
    if (state && !state.error && !pending && (state as { taskId?: string }).taskId) {
      router.refresh();
      onDone?.();
    }
  }, [state, pending, onDone, router]);

  return (
    <form action={formAction} className="space-y-4">
      {labelIds.map((id) => (
        <input key={id} type="hidden" name="labelIds" value={id} />
      ))}

      <div className="space-y-2">
        <UILabel htmlFor="title">Title</UILabel>
        <Input
          id="title"
          name="title"
          required
          maxLength={200}
          autoFocus
          defaultValue={task?.title ?? ""}
          placeholder="What needs to be done?"
        />
      </div>

      <div className="space-y-2">
        <UILabel htmlFor="description">Description</UILabel>
        <Textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={task?.description ?? ""}
          placeholder="Add more details..."
          maxLength={2000}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <UILabel>Status</UILabel>
          <input type="hidden" name="status" value={status} />
          <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todo">Incomplete</SelectItem>
              <SelectItem value="in_progress">In progress</SelectItem>
              <SelectItem value="done">Complete</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <UILabel>Priority</UILabel>
          <input type="hidden" name="priority" value={priority} />
          <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <UILabel htmlFor="dueDate">Due date</UILabel>
          <Input
            id="dueDate"
            name="dueDate"
            type="date"
            defaultValue={task?.due_date ?? ""}
          />
        </div>
        <div className="space-y-2">
          <UILabel>Assignee</UILabel>
          <input type="hidden" name="assigneeId" value={assigneeId} />
          <Select value={assigneeId || "__unassigned"} onValueChange={(v) => setAssigneeId(v === "__unassigned" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Unassigned" />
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
        </div>
      </div>

      <div className="space-y-2">
        <UILabel>Labels</UILabel>
        <LabelPicker
          labels={labels}
          selected={labelIds}
          onChange={setLabelIds}
        />
      </div>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="flex justify-end gap-2">
        {onDone && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : mode === "create" ? "Create task" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
