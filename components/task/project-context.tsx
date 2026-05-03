"use client";

import { createContext, useContext } from "react";
import type { Label, Profile } from "@/lib/types";

type ProjectContextValue = {
  projectId: string;
  labels: Label[];
  members: Profile[];
  currentUserId: string;
};

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({
  value,
  children,
}: {
  value: ProjectContextValue;
  children: React.ReactNode;
}) {
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProjectContext() {
  return useContext(ProjectContext);
}
