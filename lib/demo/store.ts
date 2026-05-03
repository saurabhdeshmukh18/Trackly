// In-memory demo store. Module-level so it persists for the lifetime of the
// Node.js process (i.e. across server requests in `next dev`/`next start`).
// Data is lost when the dev server restarts.

import type {
  Comment,
  Label,
  Profile,
  Project,
  ProjectMember,
  Task,
  TaskLabel,
} from "@/lib/types";

export const DEMO_USER = {
  id: "00000000-0000-0000-0000-000000000001",
  email: "saurabh@project.com",
  password: "12345678",
  full_name: "Saurabh",
};

type Store = {
  profiles: Profile[];
  projects: Project[];
  project_members: ProjectMember[];
  tasks: Task[];
  labels: Label[];
  task_labels: TaskLabel[];
  comments: Comment[];
};

declare global {
  // eslint-disable-next-line no-var
  var __DEMO_STORE__: Store | undefined;
}

function nowIso() {
  return new Date().toISOString();
}

function uid() {
  return "10000000-0000-4000-8000-" + Math.random().toString(16).slice(2, 14).padEnd(12, "0");
}

function seed(): Store {
  const projectId = "20000000-0000-4000-8000-000000000001";
  const t1 = "30000000-0000-4000-8000-000000000001";
  const t2 = "30000000-0000-4000-8000-000000000002";
  const t3 = "30000000-0000-4000-8000-000000000003";
  const t4 = "30000000-0000-4000-8000-000000000004";
  const l1 = "40000000-0000-4000-8000-000000000001";
  const l2 = "40000000-0000-4000-8000-000000000002";

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);

  return {
    profiles: [
      {
        id: DEMO_USER.id,
        full_name: DEMO_USER.full_name,
        email: DEMO_USER.email,
        avatar_url: null,
        created_at: nowIso(),
      },
    ],
    projects: [
      {
        id: projectId,
        name: "Welcome project",
        description: "A sample project so you can explore the UI right away.",
        color: "#6366f1",
        owner_id: DEMO_USER.id,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
    ],
    project_members: [
      { project_id: projectId, user_id: DEMO_USER.id, role: "owner", created_at: nowIso() },
    ],
    labels: [
      { id: l1, project_id: projectId, name: "Frontend", color: "#3b82f6", created_at: nowIso() },
      { id: l2, project_id: projectId, name: "Bug", color: "#ef4444", created_at: nowIso() },
    ],
    tasks: [
      {
        id: t1,
        project_id: projectId,
        title: "Set up Supabase later",
        description: "Replace the demo backend with a real Supabase project when you're ready.",
        status: "todo",
        priority: "high",
        due_date: tomorrow.toISOString().slice(0, 10),
        assignee_id: DEMO_USER.id,
        position: 1024,
        created_by: DEMO_USER.id,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
      {
        id: t2,
        project_id: projectId,
        title: "Try dragging this card to another column",
        description: null,
        status: "todo",
        priority: "medium",
        due_date: null,
        assignee_id: null,
        position: 2048,
        created_by: DEMO_USER.id,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
      {
        id: t3,
        project_id: projectId,
        title: "Click a card to open the task detail",
        description: "You can edit, comment, and add labels.",
        status: "in_progress",
        priority: "medium",
        due_date: nextWeek.toISOString().slice(0, 10),
        assignee_id: DEMO_USER.id,
        position: 1024,
        created_by: DEMO_USER.id,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
      {
        id: t4,
        project_id: projectId,
        title: "Explore the List view",
        description: "Switch to the List tab to filter by status, assignee, label, or due date.",
        status: "done",
        priority: "low",
        due_date: null,
        assignee_id: DEMO_USER.id,
        position: 1024,
        created_by: DEMO_USER.id,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
    ],
    task_labels: [
      { task_id: t1, label_id: l1 },
      { task_id: t3, label_id: l2 },
    ],
    comments: [
      {
        id: uid(),
        task_id: t3,
        author_id: DEMO_USER.id,
        body: "This is what a comment looks like.",
        created_at: nowIso(),
      },
    ],
  };
}

export function getStore(): Store {
  if (!globalThis.__DEMO_STORE__) {
    globalThis.__DEMO_STORE__ = seed();
  }
  return globalThis.__DEMO_STORE__;
}

export function newId() {
  return uid();
}
