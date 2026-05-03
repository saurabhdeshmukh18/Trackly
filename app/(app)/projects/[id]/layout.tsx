import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProjectHeader } from "@/components/project/project-header";
import { ProjectProvider } from "@/components/task/project-context";
import { getProjectLabels, getProjectMembers } from "@/lib/data";

export default async function ProjectLayout({
  children,
  modal,
  params,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (!project) notFound();

  const [labels, members] = await Promise.all([
    getProjectLabels(id),
    getProjectMembers(id),
  ]);

  return (
    <ProjectProvider
      value={{
        projectId: id,
        labels,
        members: members.map((m) => m.profile),
        currentUserId: user.id,
      }}
    >
      <div className="flex h-full flex-col">
        <ProjectHeader project={project} />
        {/* Content + side panel in a horizontal flex */}
        <div className="flex flex-1 overflow-hidden">
          <div className="flex-1 overflow-hidden">{children}</div>
          {modal}
        </div>
      </div>
    </ProjectProvider>
  );
}
