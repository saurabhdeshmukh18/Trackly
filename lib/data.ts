import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Label, Profile, Task } from "@/lib/types";

export type TaskCard = Task & {
  assignee: Pick<Profile, "id" | "full_name" | "email"> | null;
  labels: Label[];
  comment_count: number;
};

export async function getProjectMembers(projectId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("project_members")
    .select("user_id, role, profiles:profiles!project_members_user_id_fkey(id, full_name, email, avatar_url)")
    .eq("project_id", projectId);
  // Supabase returns the joined profile under the alias key; normalize.
  return (data ?? []).map((row: any) => ({
    user_id: row.user_id as string,
    role: row.role as "owner" | "member",
    profile: row.profiles as Profile,
  }));
}

export async function getProjectLabels(projectId: string): Promise<Label[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("labels")
    .select("*")
    .eq("project_id", projectId)
    .order("name", { ascending: true });
  return data ?? [];
}

export async function getProjectTasks(projectId: string): Promise<TaskCard[]> {
  const supabase = await createClient();
  const { data: tasks } = await supabase
    .from("tasks")
    .select("*")
    .eq("project_id", projectId)
    .order("status", { ascending: true })
    .order("position", { ascending: true });

  if (!tasks || tasks.length === 0) return [];

  const taskIds = tasks.map((t) => t.id);
  const assigneeIds = Array.from(
    new Set(tasks.map((t) => t.assignee_id).filter((id): id is string => Boolean(id)))
  );

  const [{ data: profiles }, { data: links }, { data: labelRows }, { data: comments }] = await Promise.all([
    assigneeIds.length > 0
      ? supabase
          .from("profiles")
          .select("id, full_name, email, avatar_url")
          .in("id", assigneeIds)
      : Promise.resolve({ data: [] as Profile[] }),
    supabase.from("task_labels").select("task_id, label_id").in("task_id", taskIds),
    supabase.from("labels").select("*").eq("project_id", projectId),
    supabase.from("comments").select("task_id").in("task_id", taskIds),
  ]);

  const profileMap = new Map(((profiles as Profile[]) ?? []).map((p) => [p.id, p]));
  const labelMap = new Map(((labelRows as Label[]) ?? []).map((l) => [l.id, l]));
  const taskLabels = new Map<string, Label[]>();
  for (const link of links ?? []) {
    const lbl = labelMap.get(link.label_id);
    if (!lbl) continue;
    const arr = taskLabels.get(link.task_id) ?? [];
    arr.push(lbl);
    taskLabels.set(link.task_id, arr);
  }
  const commentCounts = new Map<string, number>();
  for (const c of comments ?? []) {
    commentCounts.set(c.task_id, (commentCounts.get(c.task_id) ?? 0) + 1);
  }

  return tasks.map((t) => ({
    ...t,
    assignee: t.assignee_id ? (profileMap.get(t.assignee_id) ?? null) : null,
    labels: taskLabels.get(t.id) ?? [],
    comment_count: commentCounts.get(t.id) ?? 0,
  }));
}

export async function getTaskWithDetails(taskId: string) {
  const supabase = await createClient();
  const { data: task } = await supabase.from("tasks").select("*").eq("id", taskId).single();
  if (!task) return null;

  const [{ data: assignee }, { data: links }, { data: labels }, { data: comments }] = await Promise.all([
    task.assignee_id
      ? supabase
          .from("profiles")
          .select("id, full_name, email, avatar_url")
          .eq("id", task.assignee_id)
          .maybeSingle()
      : Promise.resolve({ data: null as Profile | null }),
    supabase.from("task_labels").select("label_id").eq("task_id", task.id),
    supabase.from("labels").select("*").eq("project_id", task.project_id),
    supabase
      .from("comments")
      .select("id, task_id, author_id, body, created_at, profiles:profiles!comments_author_id_fkey(id, full_name, email, avatar_url)")
      .eq("task_id", task.id)
      .order("created_at", { ascending: true }),
  ]);

  const labelIdSet = new Set((links ?? []).map((l) => l.label_id));
  const taskLabels = (labels ?? []).filter((l) => labelIdSet.has(l.id));
  const allLabels = labels ?? [];

  const normalizedComments = (comments ?? []).map((c: any) => ({
    id: c.id as string,
    task_id: c.task_id as string,
    author_id: c.author_id as string,
    body: c.body as string,
    created_at: c.created_at as string,
    author: c.profiles as Profile | null,
  }));

  return {
    task,
    assignee: assignee as Profile | null,
    labels: taskLabels,
    allLabels,
    comments: normalizedComments,
  };
}
