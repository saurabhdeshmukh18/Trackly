"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { labelSchema } from "@/lib/validations";

export type ActionResult = { error?: string };

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

export async function createLabel(
  projectId: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = labelSchema.safeParse({
    name: formData.get("name"),
    color: formData.get("color") || "#94a3b8",
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("labels")
    .insert({ project_id: projectId, name: parsed.data.name, color: parsed.data.color });
  if (error) return { error: error.message };
  revalidatePath(`/projects/${projectId}`, "layout");
  return {};
}

export async function deleteLabel(formData: FormData): Promise<void> {
  const labelId = String(formData.get("labelId") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  if (!labelId || !projectId) return;
  const { supabase } = await requireUser();
  await supabase.from("labels").delete().eq("id", labelId);
  revalidatePath(`/projects/${projectId}`, "layout");
}
