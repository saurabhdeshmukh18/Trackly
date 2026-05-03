"use client";

import { useRouter } from "next/navigation";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { TaskDetail } from "./task-detail";
import type { Comment, Label, Profile, Task } from "@/lib/types";

type CommentWithAuthor = Comment & { author: Profile | null };

export function TaskDetailModal({
  projectId,
  task,
  assignee,
  taskLabels,
  allLabels,
  comments,
}: {
  projectId: string;
  task: Task;
  assignee: Profile | null;
  taskLabels: Label[];
  allLabels: Label[];
  comments: CommentWithAuthor[];
}) {
  const router = useRouter();

  return (
    <Dialog open onOpenChange={(open) => !open && router.back()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto p-0 scrollbar-thin">
        <div className="p-6">
          <TaskDetail
            projectId={projectId}
            task={task}
            assignee={assignee}
            taskLabels={taskLabels}
            allLabels={allLabels}
            comments={comments}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
