import React, { useState, useEffect, useCallback } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { KanbanBoard } from "@/components/KanbanBoard";
import { IssueSidePanel } from "@/components/IssueSidePanel";
import { CreateIssueModal } from "@/components/CreateIssueModal";
import { api } from "@/contexts/AuthContext";
import { useProjects } from "@/contexts/ProjectsContext";
import {
  Layers,
  Palette,
  Monitor,
  Server,
  Bug,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const BOARDS: Record<string, { label: string; icon: React.ElementType; type: string }> = {
  initiatives: { label: "Initiatives", icon: Layers, type: "INITIATIVE" },
  design: { label: "Design", icon: Palette, type: "DESIGN" },
  frontend: { label: "Frontend", icon: Monitor, type: "FRONTEND" },
  backend: { label: "Backend", icon: Server, type: "BACKEND" },
  bugs: { label: "Bugs", icon: Bug, type: "BUG" },
};

export default function ProjectBoard() {
  const { projectKey, boardType } = useParams<{ projectKey: string; boardType: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { projects } = useProjects();

  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(
    searchParams.get("issue")
  );
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [projectData, setProjectData] = useState<any>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);

  const board = BOARDS[boardType || "initiatives"];

  // Fetch project info
  useEffect(() => {
    if (!projectKey) return;
    api
      .get(`/api/projects/by-key/${projectKey}`)
      .then((r) => setProjectData(r.data))
      .catch(() => {});
  }, [projectKey]);

  // Fetch users
  useEffect(() => {
    api.get("/api/users").then((r) => setAllUsers(r.data)).catch(() => {});
  }, []);

  // Fetch board issues — silent=true skips the loading spinner (used for background refreshes)
  const fetchIssues = useCallback((silent = false) => {
    if (!projectKey || !boardType) return;
    if (!silent) setLoading(true);
    api
      .get(`/api/projects/key/${projectKey}/board/${boardType}`)
      .then((r) => setIssues(r.data))
      .catch(() => { toast.error("Failed to load board issues"); })
      .finally(() => { if (!silent) setLoading(false); });
  }, [projectKey, boardType]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  // Refresh board when an issue is created from the global TopBar button
  useEffect(() => {
    const handler = () => fetchIssues(true);
    window.addEventListener('issue-created', handler);
    return () => window.removeEventListener('issue-created', handler);
  }, [fetchIssues]);

  // Refresh board when create modal closes (catches all creation paths)
  const prevModalOpen = React.useRef(createModalOpen);
  useEffect(() => {
    if (prevModalOpen.current && !createModalOpen) {
      fetchIssues(true);
    }
    prevModalOpen.current = createModalOpen;
  }, [createModalOpen, fetchIssues]);

  // Handle issue param from URL
  useEffect(() => {
    const issueParam = searchParams.get("issue");
    if (issueParam) {
      setSelectedIssueId(issueParam);
    }
  }, [searchParams]);

  const handleIssueClick = (issue: any) => {
    setSelectedIssueId(issue.issue_id);
    setSearchParams({ issue: issue.issue_id });
  };

  const handlePanelClose = (open: boolean) => {
    if (!open) {
      setSelectedIssueId(null);
      setSearchParams({});
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col h-full" data-testid="project-board-page">
        {/* Board header */}
        <div className="border-b border-black/10 bg-white px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-sm">
                  {projectKey}
                </span>
                <h1
                  className="text-xl font-bold tracking-tight"
                  style={{ fontFamily: "var(--font-heading)" }}
                  data-testid="board-title"
                >
                  {projectData?.name || projectKey}
                </h1>
              </div>
            </div>

            {/* Board tabs */}
            <div className="hidden md:flex items-center gap-0.5 ml-4 bg-gray-50 p-0.5 rounded-sm border border-black/8">
              {Object.entries(BOARDS).map(([key, b]) => {
                const Icon = b.icon;
                const isActive = key === boardType;
                return (
                  <button
                    key={key}
                    onClick={() => navigate(`/project/${projectKey}/${key}`)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-all",
                      isActive
                        ? "bg-white text-black shadow-sm border border-black/10"
                        : "text-gray-500 hover:text-gray-700"
                    )}
                    data-testid={`board-tab-${key}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-1.5 bg-black text-white px-3 py-1.5 text-xs font-medium rounded-sm hover:bg-black/90 transition-colors"
            data-testid="board-create-issue-btn"
          >
            <Plus className="w-3.5 h-3.5" />
            New {board?.label?.replace(/s$/, "") || "Issue"}
          </button>
        </div>

        {/* Mobile board tabs */}
        <div className="md:hidden border-b border-black/10 bg-white px-4 py-2 overflow-x-auto flex gap-1">
          {Object.entries(BOARDS).map(([key, b]) => {
            const Icon = b.icon;
            const isActive = key === boardType;
            return (
              <button
                key={key}
                onClick={() => navigate(`/project/${projectKey}/${key}`)}
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1 text-[10px] font-medium rounded-sm whitespace-nowrap transition-all",
                  isActive
                    ? "bg-black text-white"
                    : "text-gray-500 hover:bg-black/5"
                )}
              >
                <Icon className="w-3 h-3" />
                {b.label}
              </button>
            );
          })}
        </div>

        {/* Board content */}
        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
            </div>
          ) : (
            <KanbanBoard
              issues={issues}
              onIssueClick={handleIssueClick}
              onRefresh={fetchIssues}
              users={allUsers}
            />
          )}
        </div>
      </div>

      {/* Issue side panel */}
      <IssueSidePanel
        issueId={selectedIssueId}
        open={!!selectedIssueId}
        onOpenChange={handlePanelClose}
        onUpdated={() => fetchIssues(true)}
        users={allUsers}
      />

      {/* Create issue modal */}
      <CreateIssueModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        defaultProjectId={projectData?.project_id}
        defaultType={board?.type}
        onCreated={() => fetchIssues(true)}
      />
    </AppLayout>
  );
}
