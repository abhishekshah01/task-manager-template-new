import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { CreateIssueModal } from "@/components/CreateIssueModal";
import { CreateProjectModal } from "@/components/CreateProjectModal";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { useProjects } from "@/contexts/ProjectsContext";

const BOARD_TYPE_MAP: Record<string, string> = {
  initiatives: "INITIATIVE",
  design: "DESIGN",
  frontend: "FRONTEND",
  backend: "BACKEND",
  bugs: "BUG",
};

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createIssueOpen, setCreateIssueOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  // Detect current board context from URL so TopBar modal inherits the right defaults
  const { projectKey, boardType } = useParams<{ projectKey: string; boardType: string }>();
  const { projects } = useProjects();
  const currentProject = projectKey ? projects.find((p) => p.key === projectKey) : undefined;
  const currentIssueType = boardType ? BOARD_TYPE_MAP[boardType] : undefined;

  return (
    <div className="flex h-screen overflow-hidden" data-testid="app-layout">
      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <Sidebar onClose={() => {}} onCreateProject={() => setCreateProjectOpen(true)} />
      </div>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <Sidebar onClose={() => setMobileOpen(false)} onCreateProject={() => { setMobileOpen(false); setCreateProjectOpen(true); }} />
        </SheetContent>
      </Sheet>

      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar
          onMenuClick={() => setMobileOpen(true)}
          onCreateIssue={() => setCreateIssueOpen(true)}
        />
        <main className="flex-1 overflow-auto bg-white">
          {children}
        </main>
      </div>

      <CreateIssueModal
        open={createIssueOpen}
        onOpenChange={setCreateIssueOpen}
        defaultProjectId={currentProject?.project_id}
        defaultType={currentIssueType}
        onCreated={() => window.dispatchEvent(new Event('issue-created'))}
      />
      <CreateProjectModal open={createProjectOpen} onOpenChange={setCreateProjectOpen} />
    </div>
  );
}
