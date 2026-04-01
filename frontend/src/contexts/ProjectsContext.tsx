import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api, useAuth } from "@/contexts/AuthContext";

interface ProjectSummary {
  project_id: string;
  name: string;
  key: string;
  issue_count: number;
}

interface ProjectsContextType {
  projects: ProjectSummary[];
  fetchProjects: () => void;
  refreshProjects: () => void;
}

const ProjectsContext = createContext<ProjectsContextType | undefined>(undefined);

export const ProjectsProvider = ({ children }: { children: React.ReactNode }) => {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const { user } = useAuth();

  const fetchProjects = useCallback(() => {
    if (!user) return;
    api.get("/api/projects")
      .then((r) => {
        setProjects(
          r.data.map((p: any) => ({
            project_id: p.project_id,
            name: p.name,
            key: p.key,
            issue_count: p.issue_count || 0,
          }))
        );
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return (
    <ProjectsContext.Provider value={{ projects, fetchProjects, refreshProjects: fetchProjects }}>
      {children}
    </ProjectsContext.Provider>
  );
};

export const useProjects = (): ProjectsContextType => {
  const ctx = useContext(ProjectsContext);
  if (!ctx) throw new Error("useProjects must be used within a ProjectsProvider");
  return ctx;
};
