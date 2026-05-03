import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { TaskDetail } from "@/components/task/task-detail";
import { getTaskWithDetails } from "@/lib/data";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string; taskId: string }>;
}) {
  const { id, taskId } = await params;
  const data = await getTaskWithDetails(taskId);
  if (!data || data.task.project_id !== id) notFound();

  return (
    <div className="flex h-full flex-col">
      <div className="border-b bg-card px-6 py-3">
        <Link
          href={`/projects/${id}/board`}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to project
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
        <div className="mx-auto max-w-3xl">
          <TaskDetail
            projectId={id}
            task={data.task}
            assignee={data.assignee}
            taskLabels={data.labels}
            allLabels={data.allLabels}
            comments={data.comments}
          />
        </div>
      </div>
    </div>
  );
}
