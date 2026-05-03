import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ChevronDown,
  Home,
  CheckCircle2,
  LogOut,
  Plus,
  Settings,
  Bell,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getInitials } from "@/lib/utils";
import { ProjectSidebarList } from "@/components/project/project-sidebar-list";
import { SidebarNavLink } from "@/components/project/sidebar-nav-link";
import { SidebarCreateButton } from "@/components/project/sidebar-create-button";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, color")
    .order("created_at", { ascending: true });

  const displayName = profile?.full_name || user.email || "User";

  return (
    <div className="grid min-h-screen grid-cols-[240px_1fr]">
      {/* ──── Sidebar ──── */}
      <aside className="sidebar-bg flex h-screen flex-col border-r border-[hsl(var(--sidebar-border))]">
        {/* User profile at top */}
        <div className="px-3 pt-3 pb-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[hsl(var(--sidebar-hover))]">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-gradient-to-br from-primary to-pink-400 text-[10px] font-bold text-white">
                    {getInitials(displayName)}
                  </AvatarFallback>
                </Avatar>
                <span className="flex-1 truncate text-sm font-semibold text-[hsl(var(--sidebar-foreground))]">
                  {displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[hsl(var(--sidebar-muted))]" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                {user.email}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <form action={signOutAction}>
                <DropdownMenuItem asChild>
                  <button type="submit" className="w-full cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign out
                  </button>
                </DropdownMenuItem>
              </form>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* + Create button — Asana-style */}
        <div className="px-3 pb-2">
          <SidebarCreateButton />
        </div>

        {/* Primary nav */}
        <nav className="px-2">
          <ul className="space-y-0.5">
            <li>
              <SidebarNavLink href="/projects" exact icon={<Home className="h-[18px] w-[18px]" />}>
                Home
              </SidebarNavLink>
            </li>
            <li>
              <SidebarNavLink href="/projects" icon={<CheckCircle2 className="h-[18px] w-[18px]" />}>
                My tasks
              </SidebarNavLink>
            </li>
            <li>
              <SidebarNavLink href="/projects" icon={<Bell className="h-[18px] w-[18px]" />} disabled>
                Inbox
              </SidebarNavLink>
            </li>
          </ul>
        </nav>

        {/* Divider */}
        <div className="mx-4 mt-4 mb-2 border-t border-[hsl(var(--sidebar-border))]" />

        {/* Projects section */}
        <div className="flex items-center justify-between px-4 pb-1">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[hsl(var(--sidebar-muted))]">
            Projects
          </span>
          <Link
            href="/projects/new"
            aria-label="New project"
            className="rounded p-0.5 text-[hsl(var(--sidebar-muted))] transition-colors hover:bg-[hsl(var(--sidebar-hover))] hover:text-[hsl(var(--sidebar-foreground))]"
          >
            <Plus className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin sidebar-scrollbar px-2">
          <ProjectSidebarList projects={projects ?? []} />
        </div>
      </aside>

      {/* ──── Main content ──── */}
      <main className="flex h-screen flex-col overflow-hidden bg-background">{children}</main>
    </div>
  );
}
