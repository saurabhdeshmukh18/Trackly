import { notFound } from "next/navigation";
import { TaskSidePanel } from "@/components/task/task-side-panel";
import { getTaskWithDetails } from "@/lib/data";

export default async function InterceptedTaskPage({
  params,
}: {
  params: Promise<{ id: string; taskId: string }>;
}) {
  const { id, taskId } = await params;
  const data = await getTaskWithDetails(taskId);
  if (!data || data.task.project_id !== id) notFound();

  return (
    <TaskSidePanel
      projectId={id}
      task={data.task}
      assignee={data.assignee}
      taskLabels={data.labels}
      allLabels={data.allLabels}
      comments={data.comments}
    />
  );
}
