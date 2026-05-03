"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { taskSchema, taskStatusSchema } from "@/lib/validations";
import type { TaskStatus } from "@/lib/types";

export type ActionResult = { error?: string; taskId?: string };

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

function emptyToNull<T extends string | null | undefined>(v: T): string | null {
  if (!v) return null;
  return v;
}

export async function createTask(
  projectId: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const labelIds = formData.getAll("labelIds").map(String).filter(Boolean);
  const parsed = taskSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || null,
    status: formData.get("status") || "todo",
    priority: formData.get("priority") || "medium",
    dueDate: emptyToNull(formData.get("dueDate") as string | null),
    assigneeId: emptyToNull(formData.get("assigneeId") as string | null),
    labelIds,
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { supabase, user } = await requireUser();

  // Find max position in the target column to append.
  const { data: maxRow } = await supabase
    .from("tasks")
    .select("position")
    .eq("project_id", projectId)
    .eq("status", parsed.data.status)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextPosition = (maxRow?.position ?? 0) + 1024;

  const { data: task, error } = await supabase
    .from("tasks")
    .insert({
      project_id: projectId,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      status: parsed.data.status,
      priority: parsed.data.priority,
      due_date: parsed.data.dueDate || null,
      assignee_id: parsed.data.assigneeId || null,
      position: nextPosition,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error || !task) {
    return { error: error?.message ?? "Could not create task" };
  }

  if (parsed.data.labelIds.length > 0) {
    await supabase
      .from("task_labels")
      .insert(parsed.data.labelIds.map((label_id) => ({ task_id: task.id, label_id })));
  }

  revalidatePath(`/projects/${projectId}/board`);
  revalidatePath(`/projects/${projectId}/list`);
  return { taskId: task.id };
}

export async function updateTask(
  projectId: string,
  taskId: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const labelIds = formData.getAll("labelIds").map(String).filter(Boolean);
  const parsed = taskSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || null,
    status: formData.get("status") || "todo",
    priority: formData.get("priority") || "medium",
    dueDate: emptyToNull(formData.get("dueDate") as string | null),
    assigneeId: emptyToNull(formData.get("assigneeId") as string | null),
    labelIds,
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("tasks")
    .update({
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      status: parsed.data.status,
      priority: parsed.data.priority,
      due_date: parsed.data.dueDate || null,
      assignee_id: parsed.data.assigneeId || null,
    })
    .eq("id", taskId);
  if (error) return { error: error.message };

  // Replace label set.
  await supabase.from("task_labels").delete().eq("task_id", taskId);
  if (parsed.data.labelIds.length > 0) {
    await supabase
      .from("task_labels")
      .insert(parsed.data.labelIds.map((label_id) => ({ task_id: taskId, label_id })));
  }

  revalidatePath(`/projects/${projectId}/board`);
  revalidatePath(`/projects/${projectId}/list`);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  return { taskId };
}

export async function deleteTask(formData: FormData): Promise<void> {
  const taskId = String(formData.get("taskId") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  if (!taskId || !projectId) return;
  const { supabase } = await requireUser();
  await supabase.from("tasks").delete().eq("id", taskId);
  revalidatePath(`/projects/${projectId}/board`);
  revalidatePath(`/projects/${projectId}/list`);
}

export async function toggleTaskComplete(
  projectId: string,
  taskId: string,
  currentStatus: TaskStatus
): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const newStatus: TaskStatus = currentStatus === "done" ? "todo" : "done";
  const { error } = await supabase
    .from("tasks")
    .update({ status: newStatus })
    .eq("id", taskId);
  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/board`);
  revalidatePath(`/projects/${projectId}/list`);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  return { taskId };
}

export async function updateTaskField(
  projectId: string,
  taskId: string,
  field: string,
  value: string | null
): Promise<ActionResult> {
  const { supabase } = await requireUser();
  let error: { message: string } | null = null;

  switch (field) {
    case "title": {
      if (!value || value.trim().length === 0) return { error: "Title is required" };
      if (value.trim().length > 200) return { error: "Title is too long" };
      ({ error } = await supabase.from("tasks").update({ title: value.trim() }).eq("id", taskId));
      break;
    }
    case "description": {
      ({ error } = await supabase.from("tasks").update({ description: value || null }).eq("id", taskId));
      break;
    }
    case "status": {
      const s = taskStatusSchema.safeParse(value);
      if (!s.success) return { error: "Invalid status" };
      ({ error } = await supabase.from("tasks").update({ status: s.data }).eq("id", taskId));
      break;
    }
    case "priority": {
      if (!["low", "medium", "high", "urgent"].includes(value ?? ""))
        return { error: "Invalid priority" };
      ({ error } = await supabase.from("tasks").update({ priority: value as "low" | "medium" | "high" | "urgent" }).eq("id", taskId));
      break;
    }
    case "due_date": {
      ({ error } = await supabase.from("tasks").update({ due_date: value || null }).eq("id", taskId));
      break;
    }
    case "assignee_id": {
      ({ error } = await supabase.from("tasks").update({ assignee_id: value || null }).eq("id", taskId));
      break;
    }
    default:
      return { error: "Unknown field" };
  }

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/board`);
  revalidatePath(`/projects/${projectId}/list`);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  return { taskId };
}

export async function updateTaskLabels(
  projectId: string,
  taskId: string,
  labelIds: string[]
): Promise<ActionResult> {
  const { supabase } = await requireUser();
  await supabase.from("task_labels").delete().eq("task_id", taskId);
  if (labelIds.length > 0) {
    await supabase
      .from("task_labels")
      .insert(labelIds.map((label_id) => ({ task_id: taskId, label_id })));
  }

  revalidatePath(`/projects/${projectId}/board`);
  revalidatePath(`/projects/${projectId}/list`);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  return { taskId };
}

export async function moveTask(input: {
  projectId: string;
  taskId: string;
  status: TaskStatus;
  position: number;
}): Promise<ActionResult> {
  const status = taskStatusSchema.safeParse(input.status);
  if (!status.success) return { error: "Invalid status" };

  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("tasks")
    .update({ status: status.data, position: input.position })
    .eq("id", input.taskId);
  if (error) return { error: error.message };

  revalidatePath(`/projects/${input.projectId}/board`);
  revalidatePath(`/projects/${input.projectId}/list`);
  return {};
}
