"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { LayoutGrid, List, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { deleteProject } from "@/lib/actions/projects";
import { CreateTaskButton } from "@/components/task/create-task-button";
import { ManageLabelsButton } from "@/components/task/manage-labels-button";
import type { Project } from "@/lib/types";

export function ProjectHeader({ project }: { project: Project }) {
  const segment = useSelectedLayoutSegment();
  const tab = segment === "list" ? "list" : "board";

  return (
    <header className="shrink-0 border-b bg-card">
      <div className="flex h-14 items-center justify-between gap-3 px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="h-3 w-3 shrink-0 rounded-full shadow-sm"
            style={{ backgroundColor: project.color }}
          />
          <h1 className="truncate text-lg font-semibold text-foreground">{project.name}</h1>
        </div>
        <div className="flex items-center gap-1.5">
          <CreateTaskButton projectId={project.id} size="sm" className="rounded-full">
            <Plus className="h-4 w-4" />
            Add task
          </CreateTaskButton>
          <ManageLabelsButton projectId={project.id} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Project menu">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <form action={deleteProject}>
                <input type="hidden" name="projectId" value={project.id} />
                <DropdownMenuItem asChild>
                  <button
                    type="submit"
                    className="w-full cursor-pointer text-destructive focus:text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete project
                  </button>
                </DropdownMenuItem>
              </form>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <nav className="flex gap-0.5 px-6">
        <TabLink
          href={`/projects/${project.id}/board`}
          active={tab === "board"}
          icon={LayoutGrid}
        >
          Board
        </TabLink>
        <TabLink
          href={`/projects/${project.id}/list`}
          active={tab === "list"}
          icon={List}
        >
          List
        </TabLink>
      </nav>
    </header>
  );
}

function TabLink({
  href,
  active,
  icon: Icon,
  children,
}: {
  href: string;
  active: boolean;
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "relative inline-flex items-center gap-1.5 px-3 py-2.5 text-sm transition-colors",
        active
          ? "font-medium text-foreground"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="h-4 w-4" />
      {children}
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 -bottom-px h-[2px] rounded-full transition-colors",
          active ? "bg-primary" : "bg-transparent"
        )}
      />
    </Link>
  );
}
