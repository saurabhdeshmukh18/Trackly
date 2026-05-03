"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { commentSchema } from "@/lib/validations";

export type ActionResult = { error?: string };

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

export async function createComment(
  projectId: string,
  taskId: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = commentSchema.safeParse({ body: formData.get("body") });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("comments")
    .insert({ task_id: taskId, author_id: user.id, body: parsed.data.body });
  if (error) return { error: error.message };
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
  revalidatePath(`/projects/${projectId}/board`);
  revalidatePath(`/projects/${projectId}/list`);
  return {};
}

export async function deleteComment(formData: FormData): Promise<void> {
  const commentId = String(formData.get("commentId") ?? "");
  const taskId = String(formData.get("taskId") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  if (!commentId || !taskId || !projectId) return;
  const { supabase } = await requireUser();
  await supabase.from("comments").delete().eq("id", commentId);
  revalidatePath(`/projects/${projectId}/tasks/${taskId}`);
}
