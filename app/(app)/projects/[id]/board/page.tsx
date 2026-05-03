import { KanbanBoard } from "@/components/board/kanban-board";
import { getProjectLabels, getProjectMembers, getProjectTasks } from "@/lib/data";

export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [tasks, labels, members] = await Promise.all([
    getProjectTasks(id),
    getProjectLabels(id),
    getProjectMembers(id),
  ]);

  return (
    <div className="h-full overflow-x-auto px-5 py-4">
      <KanbanBoard
        projectId={id}
        initialTasks={tasks}
        labels={labels}
        members={members.map((m) => m.profile)}
      />
    </div>
  );
}
