import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ProjectForm } from "@/components/project/project-form";

export default function NewProjectPage() {
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-card px-6">
        <Link
          href="/projects"
          className="inline-flex items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Projects
        </Link>
        <span className="text-muted-foreground/40">/</span>
        <h1 className="text-sm font-medium text-foreground">New project</h1>
      </header>
      <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
        <div className="mx-auto max-w-xl">
          <ProjectForm />
        </div>
      </div>
    </div>
  );
}
