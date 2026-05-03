"use client";

import { useMemo, useState, useTransition } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { BoardColumn } from "./board-column";
import { TaskCard } from "./task-card";
import type { TaskCard as TaskCardType } from "@/lib/data";
import type { Label, Profile, TaskStatus } from "@/lib/types";
import { moveTask } from "@/lib/actions/tasks";

const COLUMNS: { id: TaskStatus; title: string }[] = [
  { id: "todo", title: "Incomplete" },
  { id: "in_progress", title: "In progress" },
  { id: "done", title: "Complete" },
];

export function KanbanBoard({
  projectId,
  initialTasks,
  labels,
  members,
}: {
  projectId: string;
  initialTasks: TaskCardType[];
  labels: Label[];
  members: Profile[];
}) {
  const [tasks, setTasks] = useState<TaskCardType[]>(initialTasks);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const grouped = useMemo(() => {
    const map = new Map<TaskStatus, TaskCardType[]>();
    for (const col of COLUMNS) map.set(col.id, []);
    for (const t of tasks) {
      map.get(t.status)?.push(t);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.position - b.position);
    }
    return map;
  }, [tasks]);

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) ?? null : null;

  function findContainer(id: string): TaskStatus | null {
    if (COLUMNS.some((c) => c.id === id)) return id as TaskStatus;
    const t = tasks.find((x) => x.id === id);
    return t?.status ?? null;
  }

  function handleDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function handleDragOver(e: DragOverEvent) {
    const { active, over } = e;
    if (!over) return;
    const activeIdStr = String(active.id);
    const overIdStr = String(over.id);

    const activeContainer = findContainer(activeIdStr);
    const overContainer = findContainer(overIdStr);
    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setTasks((prev) => {
      const next = prev.map((t) =>
        t.id === activeIdStr ? { ...t, status: overContainer } : t
      );
      return next;
    });
  }

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    setActiveId(null);
    if (!over) return;

    const activeIdStr = String(active.id);
    const overIdStr = String(over.id);
    const overContainer = findContainer(overIdStr);
    if (!overContainer) return;

    setTasks((prev) => {
      const movingTask = prev.find((t) => t.id === activeIdStr);
      if (!movingTask) return prev;

      // All tasks currently in target column (after the drag-over reassign).
      const columnTasks = prev
        .filter((t) => t.status === overContainer)
        .sort((a, b) => a.position - b.position);

      const fromIndex = columnTasks.findIndex((t) => t.id === activeIdStr);
      let toIndex = columnTasks.findIndex((t) => t.id === overIdStr);
      if (toIndex === -1) toIndex = columnTasks.length - 1; // dropped on column itself

      if (fromIndex === -1) return prev;

      const reordered = arrayMove(columnTasks, fromIndex, toIndex);

      // Determine new position for the moved task between neighbors.
      const movedIndex = reordered.findIndex((t) => t.id === activeIdStr);
      const before = reordered[movedIndex - 1]?.position;
      const after = reordered[movedIndex + 1]?.position;
      let newPos: number;
      if (before === undefined && after === undefined) newPos = 1024;
      else if (before === undefined) newPos = (after as number) - 1024;
      else if (after === undefined) newPos = before + 1024;
      else newPos = (before + after) / 2;

      const updated = prev.map((t) =>
        t.id === activeIdStr ? { ...t, status: overContainer, position: newPos } : t
      );

      startTransition(async () => {
        await moveTask({
          projectId,
          taskId: activeIdStr,
          status: overContainer,
          position: newPos,
        });
      });

      return updated;
    });
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-full min-w-max gap-4">
        {COLUMNS.map((col) => {
          const items = grouped.get(col.id) ?? [];
          return (
            <SortableContext
              key={col.id}
              id={col.id}
              items={items.map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <BoardColumn
                id={col.id}
                title={col.title}
                count={items.length}
                projectId={projectId}
                tasks={items}
                labels={labels}
                members={members}
              />
            </SortableContext>
          );
        })}
      </div>
      <DragOverlay>
        {activeTask ? (
          <div className="rotate-1 opacity-95">
            <TaskCard task={activeTask} projectId={projectId} dragOverlay />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
