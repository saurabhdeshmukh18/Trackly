import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ProjectCard } from "@/components/project/project-card";
import type { Project } from "@/lib/types";

export const dynamic = "force-dynamic";

type ProjectWithCounts = Project & {
  task_count: number;
  member_count: number;
};

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });

  let projectsWithCounts: ProjectWithCounts[] = [];

  if (projects && projects.length > 0) {
    const ids = projects.map((p) => p.id);
    const [{ data: taskCounts }, { data: memberCounts }] = await Promise.all([
      supabase.from("tasks").select("project_id").in("project_id", ids),
      supabase.from("project_members").select("project_id").in("project_id", ids),
    ]);
    const tCounts = new Map<string, number>();
    (taskCounts ?? []).forEach((t) => tCounts.set(t.project_id, (tCounts.get(t.project_id) ?? 0) + 1));
    const mCounts = new Map<string, number>();
    (memberCounts ?? []).forEach((m) => mCounts.set(m.project_id, (mCounts.get(m.project_id) ?? 0) + 1));

    projectsWithCounts = projects.map((p) => ({
      ...p,
      task_count: tCounts.get(p.id) ?? 0,
      member_count: mCounts.get(p.id) ?? 0,
    }));
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between border-b bg-card px-6">
        <div>
          <h1 className="text-base font-semibold text-foreground">Projects</h1>
          <p className="text-xs text-muted-foreground">
            {projectsWithCounts.length}{" "}
            {projectsWithCounts.length === 1 ? "project" : "projects"}
          </p>
        </div>
        <Button asChild size="sm" className="rounded-full">
          <Link href="/projects/new">
            <Plus className="h-4 w-4" />
            New project
          </Link>
        </Button>
      </header>
      <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
        {projectsWithCounts.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {projectsWithCounts.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="grid place-items-center rounded-xl border-2 border-dashed border-border/60 bg-card py-24 text-center">
      <div className="space-y-4">
        <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 grid place-items-center">
          <Plus className="h-6 w-6 text-primary" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">No projects yet</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Create your first project to start organizing tasks on a board or list.
        </p>
        <Button asChild className="rounded-full">
          <Link href="/projects/new">
            <Plus className="h-4 w-4" />
            New project
          </Link>
        </Button>
      </div>
    </div>
  );
}
