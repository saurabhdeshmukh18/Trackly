"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { Label } from "@/lib/types";

export function LabelPicker({
  labels,
  selected,
  onChange,
}: {
  labels: Label[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedSet = new Set(selected);
  const selectedLabels = labels.filter((l) => selectedSet.has(l.id));

  function toggle(id: string) {
    if (selectedSet.has(id)) {
      onChange(selected.filter((x) => x !== id));
    } else {
      onChange([...selected, id]);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {selectedLabels.map((l) => (
          <span
            key={l.id}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-white"
            style={{ backgroundColor: l.color }}
          >
            {l.name}
            <button
              type="button"
              onClick={() => toggle(l.id)}
              className="opacity-80 hover:opacity-100"
              aria-label={`Remove ${l.name}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-7 gap-1 text-xs">
              <Plus className="h-3 w-3" />
              {selectedLabels.length === 0 ? "Add label" : "Edit"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-2" align="start">
            {labels.length === 0 ? (
              <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                No labels yet. Create one from the project header.
              </p>
            ) : (
              <ul className="max-h-64 space-y-0.5 overflow-y-auto">
                {labels.map((l) => {
                  const checked = selectedSet.has(l.id);
                  return (
                    <li key={l.id}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent",
                          checked && "bg-accent"
                        )}
                      >
                        <Checkbox checked={checked} onCheckedChange={() => toggle(l.id)} />
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: l.color }}
                        />
                        <span className="truncate">{l.name}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
