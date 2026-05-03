import Link from "next/link";
import { ListTodo, Users } from "lucide-react";

type Props = {
  project: {
    id: string;
    name: string;
    description: string | null;
    color: string;
    task_count: number;
    member_count: number;
  };
};

export function ProjectCard({ project }: Props) {
  return (
    <Link
      href={`/projects/${project.id}/board`}
      className="group block overflow-hidden rounded-lg border bg-card shadow-sm transition-all hover:shadow-md"
    >
      {/* Color strip at top */}
      <div
        className="h-1.5"
        style={{ backgroundColor: project.color }}
      />
      <div className="p-5">
        <div className="flex items-center gap-3 mb-2">
          <span
            className="h-8 w-8 shrink-0 rounded-lg"
            style={{
              backgroundColor: project.color,
              opacity: 0.15,
            }}
          />
          <h3 className="line-clamp-1 text-[15px] font-semibold text-foreground leading-tight">
            {project.name}
          </h3>
        </div>
        {project.description ? (
          <p className="line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground leading-relaxed">
            {project.description}
          </p>
        ) : (
          <p className="min-h-[2.5rem] text-sm italic text-muted-foreground/50">
            No description
          </p>
        )}
        <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ListTodo className="h-3.5 w-3.5" />
            {project.task_count} {project.task_count === 1 ? "task" : "tasks"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            {project.member_count}
          </span>
        </div>
      </div>
    </Link>
  );
}
