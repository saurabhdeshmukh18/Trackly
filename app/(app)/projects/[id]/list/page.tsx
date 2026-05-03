import { TaskListView } from "@/components/list/task-list-view";
import { getProjectLabels, getProjectMembers, getProjectTasks } from "@/lib/data";
import type { TaskStatus } from "@/lib/types";

const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];

export default async function ListPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    status?: string;
    assignee?: string;
    label?: string;
    due?: string;
    q?: string;
  }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  const [tasks, labels, members] = await Promise.all([
    getProjectTasks(id),
    getProjectLabels(id),
    getProjectMembers(id),
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filtered = tasks.filter((t) => {
    if (sp.status && sp.status !== "all") {
      if (sp.status === "incomplete" && t.status === "done") return false;
      if (sp.status === "done" && t.status !== "done") return false;
    }
    if (sp.assignee) {
      if (sp.assignee === "unassigned" && t.assignee_id) return false;
      if (sp.assignee !== "unassigned" && t.assignee_id !== sp.assignee) return false;
    }
    if (sp.label && !t.labels.some((l) => l.id === sp.label)) return false;
    if (sp.due) {
      if (!t.due_date && sp.due !== "none") return false;
      if (sp.due === "overdue") {
        const d = t.due_date ? new Date(t.due_date) : null;
        if (!d || d.getTime() >= today.getTime() || t.status === "done") return false;
      } else if (sp.due === "today") {
        const d = t.due_date ? new Date(t.due_date) : null;
        if (!d || d.toDateString() !== today.toDateString()) return false;
      } else if (sp.due === "week") {
        const d = t.due_date ? new Date(t.due_date) : null;
        if (!d) return false;
        const weekFromNow = new Date(today);
        weekFromNow.setDate(weekFromNow.getDate() + 7);
        if (d.getTime() > weekFromNow.getTime() || d.getTime() < today.getTime()) return false;
      } else if (sp.due === "none") {
        if (t.due_date) return false;
      }
    }
    if (sp.q && !t.title.toLowerCase().includes(sp.q.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="h-full overflow-hidden">
      <TaskListView
        projectId={id}
        tasks={filtered}
        totalTaskCount={tasks.length}
        labels={labels}
        members={members.map((m) => m.profile)}
        statuses={STATUSES}
      />
    </div>
  );
}
