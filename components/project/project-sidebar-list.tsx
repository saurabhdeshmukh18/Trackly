"use client";

import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { cn } from "@/lib/utils";

type Item = { id: string; name: string; color: string };

export function ProjectSidebarList({ projects }: { projects: Item[] }) {
  const segments = useSelectedLayoutSegments();
  const activeId = segments[1] || null;

  if (projects.length === 0) {
    return (
      <p className="px-3 py-3 text-xs text-[hsl(var(--sidebar-muted))]">
        No projects yet.
      </p>
    );
  }

  return (
    <ul className="space-y-0.5">
      {projects.map((p) => {
        const active = p.id === activeId;
        return (
          <li key={p.id}>
            <Link
              href={`/projects/${p.id}/board`}
              className={cn("sidebar-item gap-2.5", active && "sidebar-item-active font-medium")}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              <span className="truncate text-[13px]">{p.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
