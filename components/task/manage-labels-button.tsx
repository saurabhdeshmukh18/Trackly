"use client";

import { useActionState, useState } from "react";
import { Tags, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label as UILabel } from "@/components/ui/label";
import { useProjectContext } from "@/components/task/project-context";
import { createLabel, deleteLabel } from "@/lib/actions/labels";
import { cn } from "@/lib/utils";

const PALETTE = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#eab308",
  "#84cc16",
  "#10b981",
  "#14b8a6",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#94a3b8",
];

export function ManageLabelsButton({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const ctx = useProjectContext();
  const labels = ctx?.labels ?? [];

  const [color, setColor] = useState(PALETTE[0]);
  const action = createLabel.bind(null, projectId);
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)} size="sm">
        <Tags className="h-4 w-4" />
        Labels
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage labels</DialogTitle>
            <DialogDescription>
              Create labels to categorize tasks across this project.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {labels.length === 0 ? (
              <p className="text-sm text-muted-foreground">No labels yet.</p>
            ) : (
              <ul className="space-y-1">
                {labels.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-center justify-between rounded-md border p-2"
                  >
                    <span className="inline-flex items-center gap-2 text-sm">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: l.color }}
                      />
                      {l.name}
                    </span>
                    <form action={deleteLabel}>
                      <input type="hidden" name="labelId" value={l.id} />
                      <input type="hidden" name="projectId" value={projectId} />
                      <Button
                        type="submit"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        aria-label={`Delete ${l.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form action={formAction} className="space-y-3 border-t pt-4">
            <input type="hidden" name="color" value={color} />
            <div className="space-y-2">
              <UILabel htmlFor="label-name">New label</UILabel>
              <Input
                id="label-name"
                name="name"
                required
                maxLength={40}
                placeholder="e.g. Frontend"
              />
            </div>
            <div className="space-y-2">
              <UILabel>Color</UILabel>
              <div className="flex flex-wrap gap-2">
                {PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={cn(
                      "h-6 w-6 rounded-full transition-transform",
                      color === c
                        ? "ring-2 ring-offset-2 ring-foreground"
                        : "hover:scale-110"
                    )}
                    style={{ backgroundColor: c }}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            </div>
            {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
            <div className="flex justify-end">
              <Button type="submit" disabled={pending}>
                {pending ? "Creating..." : "Add label"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
