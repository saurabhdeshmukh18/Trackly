"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TaskForm } from "@/components/task/task-form";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { useProjectContext } from "@/components/task/project-context";

export function SidebarCreateButton() {
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const ctx = useProjectContext();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex w-full items-center gap-2 rounded-full bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
            <Plus className="h-4 w-4" />
            Create
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          {ctx ? (
            <DropdownMenuItem onClick={() => setTaskDialogOpen(true)}>
              Task
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled>
              Task (open a project first)
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild>
            <Link href="/projects/new">Project</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {ctx && (
        <Dialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create task</DialogTitle>
            </DialogHeader>
            <TaskForm
              projectId={ctx.projectId}
              mode="create"
              onDone={() => setTaskDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
