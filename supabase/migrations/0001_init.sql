-- Project Tracker schema + RLS policies
-- Run this in the Supabase SQL editor (or via `supabase db push`).

-- ============================================================
-- Extensions
-- ============================================================
create extension if not exists "pgcrypto";

-- ============================================================
-- Enums
-- ============================================================
do $$ begin
  create type task_status as enum ('todo', 'in_progress', 'done');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type member_role as enum ('owner', 'member');
exception when duplicate_object then null; end $$;

-- ============================================================
-- profiles (1:1 with auth.users)
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  email text,
  created_at timestamptz not null default now()
);

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- projects
-- ============================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  color text not null default '#6366f1',
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_owner_idx on public.projects(owner_id);

-- ============================================================
-- project_members
-- ============================================================
create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role member_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index if not exists project_members_user_idx on public.project_members(user_id);

-- Auto-add the owner as a member when a project is created.
create or replace function public.handle_new_project()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.project_members (project_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_project_created on public.projects;
create trigger on_project_created
  after insert on public.projects
  for each row execute function public.handle_new_project();

-- ============================================================
-- tasks
-- ============================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  status task_status not null default 'todo',
  priority task_priority not null default 'medium',
  due_date date,
  assignee_id uuid references public.profiles(id) on delete set null,
  position double precision not null default 0,
  created_by uuid not null references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tasks_project_idx on public.tasks(project_id);
create index if not exists tasks_assignee_idx on public.tasks(assignee_id);
create index if not exists tasks_status_position_idx on public.tasks(project_id, status, position);

-- ============================================================
-- labels
-- ============================================================
create table if not exists public.labels (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  color text not null default '#94a3b8',
  created_at timestamptz not null default now(),
  unique (project_id, name)
);
create index if not exists labels_project_idx on public.labels(project_id);

-- ============================================================
-- task_labels (many-to-many)
-- ============================================================
create table if not exists public.task_labels (
  task_id uuid not null references public.tasks(id) on delete cascade,
  label_id uuid not null references public.labels(id) on delete cascade,
  primary key (task_id, label_id)
);

-- ============================================================
-- comments
-- ============================================================
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists comments_task_idx on public.comments(task_id, created_at);

-- ============================================================
-- updated_at trigger
-- ============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists tasks_updated_at on public.tasks;
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

-- ============================================================
-- Helper: is_project_member
-- A SECURITY DEFINER function to avoid RLS recursion when
-- checking membership inside RLS policies of other tables.
-- ============================================================
create or replace function public.is_project_member(_project_id uuid, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = _project_id and user_id = _user_id
  );
$$;

create or replace function public.is_project_owner(_project_id uuid, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = _project_id and user_id = _user_id and role = 'owner'
  );
$$;

-- ============================================================
-- Enable RLS
-- ============================================================
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;
alter table public.labels enable row level security;
alter table public.task_labels enable row level security;
alter table public.comments enable row level security;

-- ============================================================
-- profiles policies
-- ============================================================
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ============================================================
-- projects policies
-- ============================================================
drop policy if exists "projects_select_members" on public.projects;
create policy "projects_select_members" on public.projects
  for select to authenticated
  using (public.is_project_member(id, auth.uid()));

drop policy if exists "projects_insert_self" on public.projects;
create policy "projects_insert_self" on public.projects
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "projects_update_owner" on public.projects;
create policy "projects_update_owner" on public.projects
  for update to authenticated
  using (public.is_project_owner(id, auth.uid()))
  with check (public.is_project_owner(id, auth.uid()));

drop policy if exists "projects_delete_owner" on public.projects;
create policy "projects_delete_owner" on public.projects
  for delete to authenticated
  using (public.is_project_owner(id, auth.uid()));

-- ============================================================
-- project_members policies
-- ============================================================
drop policy if exists "members_select_self_or_member" on public.project_members;
create policy "members_select_self_or_member" on public.project_members
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_project_member(project_id, auth.uid())
  );

drop policy if exists "members_insert_owner" on public.project_members;
create policy "members_insert_owner" on public.project_members
  for insert to authenticated
  with check (
    -- Allow the auto-trigger (owner being added on project create) and explicit owner adds.
    public.is_project_owner(project_id, auth.uid())
    or user_id = auth.uid()
  );

drop policy if exists "members_delete_owner" on public.project_members;
create policy "members_delete_owner" on public.project_members
  for delete to authenticated
  using (public.is_project_owner(project_id, auth.uid()));

-- ============================================================
-- tasks policies
-- ============================================================
drop policy if exists "tasks_select_members" on public.tasks;
create policy "tasks_select_members" on public.tasks
  for select to authenticated
  using (public.is_project_member(project_id, auth.uid()));

drop policy if exists "tasks_insert_members" on public.tasks;
create policy "tasks_insert_members" on public.tasks
  for insert to authenticated
  with check (public.is_project_member(project_id, auth.uid()));

drop policy if exists "tasks_update_members" on public.tasks;
create policy "tasks_update_members" on public.tasks
  for update to authenticated
  using (public.is_project_member(project_id, auth.uid()))
  with check (public.is_project_member(project_id, auth.uid()));

drop policy if exists "tasks_delete_members" on public.tasks;
create policy "tasks_delete_members" on public.tasks
  for delete to authenticated
  using (public.is_project_member(project_id, auth.uid()));

-- ============================================================
-- labels policies
-- ============================================================
drop policy if exists "labels_select_members" on public.labels;
create policy "labels_select_members" on public.labels
  for select to authenticated
  using (public.is_project_member(project_id, auth.uid()));

drop policy if exists "labels_write_members" on public.labels;
create policy "labels_write_members" on public.labels
  for all to authenticated
  using (public.is_project_member(project_id, auth.uid()))
  with check (public.is_project_member(project_id, auth.uid()));

-- ============================================================
-- task_labels policies (joined to tasks via project membership)
-- ============================================================
drop policy if exists "task_labels_select_members" on public.task_labels;
create policy "task_labels_select_members" on public.task_labels
  for select to authenticated
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_labels.task_id
        and public.is_project_member(t.project_id, auth.uid())
    )
  );

drop policy if exists "task_labels_write_members" on public.task_labels;
create policy "task_labels_write_members" on public.task_labels
  for all to authenticated
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_labels.task_id
        and public.is_project_member(t.project_id, auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.tasks t
      where t.id = task_labels.task_id
        and public.is_project_member(t.project_id, auth.uid())
    )
  );

-- ============================================================
-- comments policies
-- ============================================================
drop policy if exists "comments_select_members" on public.comments;
create policy "comments_select_members" on public.comments
  for select to authenticated
  using (
    exists (
      select 1 from public.tasks t
      where t.id = comments.task_id
        and public.is_project_member(t.project_id, auth.uid())
    )
  );

drop policy if exists "comments_insert_members" on public.comments;
create policy "comments_insert_members" on public.comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.tasks t
      where t.id = comments.task_id
        and public.is_project_member(t.project_id, auth.uid())
    )
  );

drop policy if exists "comments_delete_author" on public.comments;
create policy "comments_delete_author" on public.comments
  for delete to authenticated
  using (author_id = auth.uid());
