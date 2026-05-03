"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronRight, MessageSquare, Search, X } from "lucide-react";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PriorityFlag } from "@/components/task/priority-flag";
import { TaskCheckbox } from "@/components/task/task-checkbox";
import { cn, formatDate, getInitials, isOverdue } from "@/lib/utils";
import type { Label, Profile, TaskStatus } from "@/lib/types";
import type { TaskCard } from "@/lib/data";

type GroupKey = "incomplete" | "complete";

const GROUPS: { key: GroupKey; label: string; dot: string; statuses: TaskStatus[] }[] = [
  { key: "incomplete", label: "Incomplete", dot: "bg-slate-400", statuses: ["todo", "in_progress"] },
  { key: "complete", label: "Complete", dot: "bg-emerald-500", statuses: ["done"] },
];

export function TaskListView({
  projectId,
  tasks,
  totalTaskCount,
  labels,
  members,
  statuses,
}: {
  projectId: string;
  tasks: TaskCard[];
  totalTaskCount: number;
  labels: Label[];
  members: Profile[];
  statuses: TaskStatus[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [collapsed, setCollapsed] = useState<Record<GroupKey, boolean>>({
    incomplete: false,
    complete: false,
  });

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (!value || value === "all" || value === "") next.delete(key);
    else next.set(key, value);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  const hasFilters =
    Boolean(searchParams.get("status")) ||
    Boolean(searchParams.get("assignee")) ||
    Boolean(searchParams.get("label")) ||
    Boolean(searchParams.get("due")) ||
    Boolean(searchParams.get("q"));

  const grouped = new Map<GroupKey, TaskCard[]>();
  for (const g of GROUPS) grouped.set(g.key, []);
  for (const t of tasks) {
    const group = t.status === "done" ? "complete" : "incomplete";
    grouped.get(group)?.push(t);
  }

  return (
    <div className="flex h-full flex-col">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2 border-b bg-card px-6 py-2.5">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            defaultValue={searchParams.get("q") ?? ""}
            onChange={(e) => setParam("q", e.target.value)}
            className="h-8 w-52 pl-8 text-sm bg-background"
          />
        </div>
        <FilterSelect
          value={searchParams.get("status") ?? "all"}
          onChange={(v) => setParam("status", v)}
          placeholder="Status"
          width="w-36"
          options={[
            { value: "all", label: "All statuses" },
            { value: "incomplete", label: "Incomplete" },
            { value: "done", label: "Complete" },
          ]}
        />
        <FilterSelect
          value={searchParams.get("assignee") ?? "all"}
          onChange={(v) => setParam("assignee", v)}
          placeholder="Assignee"
          width="w-40"
          options={[
            { value: "all", label: "All assignees" },
            { value: "unassigned", label: "Unassigned" },
            ...members.map((m) => ({ value: m.id, label: m.full_name || m.email || "" })),
          ]}
        />
        <FilterSelect
          value={searchParams.get("label") ?? "all"}
          onChange={(v) => setParam("label", v)}
          placeholder="Label"
          width="w-36"
          options={[
            { value: "all", label: "All labels" },
            ...labels.map((l) => ({ value: l.id, label: l.name })),
          ]}
        />
        <FilterSelect
          value={searchParams.get("due") ?? "all"}
          onChange={(v) => setParam("due", v)}
          placeholder="Due"
          width="w-36"
          options={[
            { value: "all", label: "Any due date" },
            { value: "overdue", label: "Overdue" },
            { value: "today", label: "Due today" },
            { value: "week", label: "Due this week" },
            { value: "none", label: "No due date" },
          ]}
        />
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-muted-foreground"
            onClick={() => router.replace(pathname, { scroll: false })}
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
        <span className="ml-auto text-xs text-muted-foreground">
          {tasks.length} of {totalTaskCount}
        </span>
      </div>

      {/* Column header — Asana style */}
      <div className="grid grid-cols-[minmax(0,1fr)_120px_120px_100px_60px] items-center gap-2 border-b bg-background px-6 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <div className="pl-7">Name</div>
        <div>Due date</div>
        <div>Assignee</div>
        <div>Priority</div>
        <div className="text-right">Labels</div>
      </div>

      {/* Rows */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {tasks.length === 0 ? (
          <div className="grid place-items-center py-24 text-sm text-muted-foreground">
            {hasFilters ? "No tasks match these filters." : "No tasks yet."}
          </div>
        ) : (
          <ul>
            {GROUPS.map((group) => {
              const items = grouped.get(group.key) ?? [];
              if (items.length === 0) return null;
              const isCollapsed = collapsed[group.key];
              return (
                <li key={group.key}>
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsed((s) => ({ ...s, [group.key]: !s[group.key] }))
                    }
                    className="sticky top-0 z-10 flex w-full items-center gap-2 border-b bg-background px-6 py-2 text-left text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent/60"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                    <span className={cn("h-2.5 w-2.5 rounded-full", group.dot)} />
                    <span className="uppercase tracking-wider">{group.label}</span>
                    <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                      {items.length}
                    </span>
                  </button>
                  {!isCollapsed && (
                    <ul>
                      {items.map((t) => (
                        <li key={t.id} className="border-b border-border/40 last:border-b-0">
                          <div className="grid grid-cols-[minmax(0,1fr)_120px_120px_100px_60px] items-center gap-2 px-6 py-1.5 transition-colors hover:bg-accent/40">
                            {/* Name + checkbox + inline meta */}
                            <div className="flex items-center gap-2 min-w-0">
                              <TaskCheckbox
                                projectId={projectId}
                                taskId={t.id}
                                status={t.status}
                              />
                              <Link
                                href={`/projects/${projectId}/tasks/${t.id}`}
                                scroll={false}
                                className={cn(
                                  "truncate text-sm text-foreground hover:text-primary transition-colors",
                                  t.status === "done" && "line-through text-muted-foreground"
                                )}
                              >
                                {t.title}
                              </Link>
                              {t.comment_count > 0 && (
                                <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-muted-foreground">
                                  <MessageSquare className="h-3 w-3" />
                                  {t.comment_count}
                                </span>
                              )}
                            </div>
                            {/* Due date */}
                            <span
                              className={cn(
                                "text-xs text-muted-foreground",
                                isOverdue(t.due_date, t.status) && "text-destructive font-medium"
                              )}
                            >
                              {t.due_date ? formatDate(t.due_date) : (
                                <span className="text-muted-foreground/30">--</span>
                              )}
                            </span>
                            {/* Assignee */}
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              {t.assignee ? (
                                <>
                                  <Avatar className="h-5 w-5">
                                    <AvatarFallback className="bg-primary/10 text-[9px] font-semibold text-primary">
                                      {getInitials(
                                        t.assignee.full_name || t.assignee.email
                                      )}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="truncate">
                                    {t.assignee.full_name || t.assignee.email}
                                  </span>
                                </>
                              ) : (
                                <span className="text-muted-foreground/30">--</span>
                              )}
                            </span>
                            {/* Priority */}
                            <span className="text-xs">
                              <PriorityFlag priority={t.priority} showLabel />
                            </span>
                            {/* Labels */}
                            <span className="flex justify-end gap-1">
                              {t.labels.slice(0, 2).map((l) => (
                                <span
                                  key={l.id}
                                  className="inline-block h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: l.color }}
                                  title={l.name}
                                />
                              ))}
                              {t.labels.length > 2 && (
                                <span className="text-[10px] text-muted-foreground">
                                  +{t.labels.length - 2}
                                </span>
                              )}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  placeholder,
  options,
  width,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: { value: string; label: string }[];
  width: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-8 text-sm bg-background", width)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
