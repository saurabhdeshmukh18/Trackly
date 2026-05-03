# Project Tracker

A lightweight, Asana-style project tracker built with **Next.js 15 + Supabase + Tailwind CSS**.

## Features

- Email/password authentication (Supabase Auth)
- Projects with members, color, and description
- Tasks with title, description, status, priority, due date, and assignee
- Two views per project:
  - **Board** – Kanban with drag-and-drop reordering across `To do`, `In progress`, `Done`
  - **List** – sortable table with filters (status, assignee, label, due date) via URL params
- Task detail modal (with deep-linkable URL) to edit tasks
- Comments on tasks
- Project-scoped labels with colored chips

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, Server Components, Server Actions) |
| Language | TypeScript |
| Styling | Tailwind CSS + shadcn/ui (Radix primitives) |
| Database / Auth | Supabase (Postgres + Auth + Row-Level Security) |
| Drag-and-drop | `@dnd-kit/core` + `@dnd-kit/sortable` |
| Validation | `zod` |

## Quick start

### Option A: Demo mode (no Supabase required)

The app ships with a built-in **demo mode** so you can run it instantly without setting anything up. It activates automatically when no Supabase URL is configured.

```bash
npm install --legacy-peer-deps
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with:

- **Email:** `saurabh@project.com`
- **Password:** `12345678`

A sample project with a few tasks, labels, and a comment is pre-seeded. All data lives in process memory — restart the dev server and it resets. Sign-up is disabled in demo mode.

### Option B: Real Supabase backend

#### 1. Install dependencies

```bash
npm install --legacy-peer-deps
```

> The `--legacy-peer-deps` flag is needed because some peer dependency declarations haven't caught up to React 19 yet.

#### 2. Create a Supabase project

1. Go to [app.supabase.com](https://app.supabase.com) and create a new project (the free tier is plenty for this app).
2. Open **Project Settings → API** and copy the `Project URL` and `anon public` API key.

#### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

#### 4. Apply the database schema

Open the **SQL Editor** in your Supabase dashboard, paste the contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql), and run it.

This creates all tables, indexes, triggers (auto-create profile on signup; auto-add owner as project member), and Row-Level-Security policies that restrict every row to authenticated members of the corresponding project.

#### 5. (Optional) Disable email confirmation for local dev

In Supabase: **Authentication → Providers → Email** and toggle off "Confirm email" so accounts work immediately without clicking a confirmation link.

#### 6. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign up.

## Project structure

```
app/
  (auth)/                  # /login, /signup (public)
  (app)/                   # auth-guarded app shell with sidebar
    projects/              # /projects, /projects/new
    projects/[id]/         # /projects/[id]/board, /projects/[id]/list
    projects/[id]/tasks/[taskId]/  # standalone task page
    projects/[id]/@modal/...       # intercepted route for the task modal
components/
  ui/                      # shadcn primitives (button, dialog, select, ...)
  board/                   # KanbanBoard, BoardColumn, TaskCard
  list/                    # TaskListView with filters
  task/                    # TaskForm, TaskDetail, CommentSection, LabelPicker, ManageLabels
  project/                 # ProjectHeader, ProjectCard, ProjectForm, sidebar
lib/
  supabase/{client,server,middleware}.ts
  actions/{auth,projects,tasks,labels,comments}.ts   # Server Actions
  data.ts                  # server-only data fetchers
  validations.ts           # zod schemas
  types.ts                 # Database types
supabase/migrations/0001_init.sql
middleware.ts              # session refresh + auth gate
```

## How auth works

- `middleware.ts` runs on every request and refreshes the Supabase session cookie.
- It also redirects unauthenticated users to `/login` (except for public pages) and signed-in users away from `/login`/`/signup`.
- `app/(app)/layout.tsx` does a server-side check via `supabase.auth.getUser()` as a final gate.

## How drag-and-drop works

- Each task has a numeric `position` column scoped to its project + status.
- On drag end, the new position is computed as the midpoint between the surrounding cards (or `±1024` at the edges) and persisted via the `moveTask` Server Action.
- The optimistic update is applied immediately in client state.

## Production build

```bash
npm run build
npm run start
```

## What's intentionally out of scope

Subtasks, file attachments, notifications/emails, multiple workspaces, calendar/timeline, Gantt charts, custom fields, billing.
