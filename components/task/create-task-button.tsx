"use client";

import { useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TaskForm } from "@/components/task/task-form";
import type { TaskStatus } from "@/lib/types";

type Props = ButtonProps & {
  projectId: string;
  defaultStatus?: TaskStatus;
};

export function CreateTaskButton({
  projectId,
  defaultStatus = "todo",
  children,
  ...buttonProps
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button {...buttonProps} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create task</DialogTitle>
          </DialogHeader>
          <TaskForm
            projectId={projectId}
            defaultStatus={defaultStatus}
            mode="create"
            onDone={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
