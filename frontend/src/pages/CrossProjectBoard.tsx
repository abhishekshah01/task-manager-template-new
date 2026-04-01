import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { KanbanBoard } from "@/components/KanbanBoard";
import { IssueSidePanel } from "@/components/IssueSidePanel";
import { api } from "@/contexts/AuthContext";
import { useProjects } from "@/contexts/ProjectsContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Globe } from "lucide-react";
import { toast } from "sonner";

const TYPE_FILTERS = [
  { value: "_all", label: "All Types" },
  { value: "INITIATIVE", label: "Initiatives" },
  { value: "DESIGN", label: "Design" },
  { value: "FRONTEND", label: "Frontend" },
  { value: "BACKEND", label: "Backend" },
  { value: "QA", label: "QA" },
  { value: "BUG", label: "Bugs" },
];

const ENVIRONMENTS = ["EPH", "DEV", "PROD"] as const;

const TEAM_FOR_TYPE: Record<string, string> = {
  DESIGN: "DESIGN",
  FRONTEND: "FRONTEND",
  BACKEND: "BACKEND",
  QA: "QA",
};

export default function CrossProjectBoard() {
  const { projects } = useProjects();
  const [searchParams, setSearchParams] = useSearchParams();

  const [issues, setIssues] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [typeFilter, setTypeFilter] = useState(searchParams.get("type") || "_all");
  const [assigneeFilter, setAssigneeFilter] = useState(searchParams.get("assignee") || "_all");
  const [projectFilter, setProjectFilter] = useState(searchParams.get("project") || "_all");
  const [envFilters, setEnvFilters] = useState<Set<string>>(new Set(ENVIRONMENTS));

  // Side panel
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(
    searchParams.get("issue")
  );

  // Fetch users on mount
  useEffect(() => {
    api.get("/api/users").then((r) => setAllUsers(r.data)).catch(() => { toast.error("Failed to load users"); });
  }, []);

  // Filtered assignee list based on selected type
  const filteredUsers = useMemo(() => {
    const actualType = typeFilter === "_all" ? "" : typeFilter;
    if (!actualType || actualType === "INITIATIVE") return allUsers;
    if (actualType === "BUG") return allUsers;
    const team = TEAM_FOR_TYPE[actualType];
    if (!team) return allUsers;
    return allUsers.filter((u) => u.team === team);
  }, [allUsers, typeFilter]);

  // Fetch board data
  const fetchIssues = useCallback(() => {
    setLoading(true);
    const actualType = typeFilter === "_all" ? "" : typeFilter;
    const actualAssignee = assigneeFilter === "_all" ? "" : assigneeFilter;
    const actualProject = projectFilter === "_all" ? "" : projectFilter;

    const params = new URLSearchParams();
    if (actualType) params.set("issue_type", actualType);
    if (actualAssignee) params.set("assignee_id", actualAssignee);
    if (actualProject) params.set("project_id", actualProject);
    if (actualType === "BUG" && envFilters.size < 3 && envFilters.size > 0) {
      params.set("environments", Array.from(envFilters).join(","));
    }

    api
      .get(`/api/cross-project/board?${params.toString()}`)
      .then((r) => setIssues(r.data))
      .catch(() => { toast.error("Failed to load cross-project issues"); })
      .finally(() => setLoading(false));
  }, [typeFilter, assigneeFilter, projectFilter, envFilters]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  // When type changes, reset assignee if the user is no longer in filtered list
  useEffect(() => {
    if (assigneeFilter && assigneeFilter !== "_all") {
      const stillValid = filteredUsers.some((u) => u.user_id === assigneeFilter);
      if (!stillValid) setAssigneeFilter("_all");
    }
  }, [typeFilter, filteredUsers, assigneeFilter]);

  // Sync URL
  useEffect(() => {
    const params: Record<string, string> = {};
    if (typeFilter && typeFilter !== "_all") params.type = typeFilter;
    if (assigneeFilter && assigneeFilter !== "_all") params.assignee = assigneeFilter;
    if (projectFilter && projectFilter !== "_all") params.project = projectFilter;
    if (selectedIssueId) params.issue = selectedIssueId;
    setSearchParams(params, { replace: true });
  }, [typeFilter, assigneeFilter, projectFilter, selectedIssueId, setSearchParams]);

  const toggleEnv = (env: string) => {
    setEnvFilters((prev) => {
      const next = new Set(prev);
      if (next.has(env)) {
        if (next.size > 1) next.delete(env); // keep at least one
      } else {
        next.add(env);
      }
      return next;
    });
  };

  const handleIssueClick = (issue: any) => {
    setSelectedIssueId(issue.issue_id);
  };

  const handlePanelClose = (open: boolean) => {
    if (!open) setSelectedIssueId(null);
  };

  return (
    <AppLayout>
      <div className="flex flex-col h-full" data-testid="cross-project-page">
        {/* Header */}
        <div className="border-b border-black/10 bg-white px-6 py-4 flex-shrink-0">
          <div className="flex items-center gap-3 mb-4">
            <Globe className="w-5 h-5 text-gray-500" />
            <h1
              className="text-xl font-bold tracking-tight"
              style={{ fontFamily: "var(--font-heading)" }}
              data-testid="cross-project-title"
            >
              Cross Project
            </h1>
            <span className="text-[10px] font-mono font-bold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-sm">
              {issues.length} issues
            </span>
          </div>

          {/* Filter bar */}
          <div className="flex items-center gap-3 flex-wrap" data-testid="cross-project-filters">
            {/* Type filter */}
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40 h-8 text-xs rounded-sm border-black/15" data-testid="filter-type">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent className="rounded-sm">
                {TYPE_FILTERS.map((t) => (
                  <SelectItem key={t.value} value={t.value} className="text-xs">
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Assignee filter */}
            <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
              <SelectTrigger className="w-44 h-8 text-xs rounded-sm border-black/15" data-testid="filter-assignee">
                <SelectValue placeholder="All Assignees" />
              </SelectTrigger>
              <SelectContent className="rounded-sm">
                <SelectItem value="_all" className="text-xs">All Assignees</SelectItem>
                {filteredUsers.map((u: any) => (
                  <SelectItem key={u.user_id} value={u.user_id} className="text-xs">
                    {u.name}{u.team ? ` (${u.team})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Project filter */}
            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger className="w-44 h-8 text-xs rounded-sm border-black/15" data-testid="filter-project">
                <SelectValue placeholder="All Projects" />
              </SelectTrigger>
              <SelectContent className="rounded-sm">
                <SelectItem value="_all" className="text-xs">All Projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.project_id} value={p.project_id} className="text-xs">
                    {p.key} — {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Environment checkboxes (only when Bugs type selected) */}
            {typeFilter === "BUG" && (
              <div className="flex items-center gap-2 ml-2 pl-3 border-l border-black/10">
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mr-1">
                  Env:
                </span>
                {ENVIRONMENTS.map((env) => (
                  <label
                    key={env}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-sm border text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      envFilters.has(env)
                        ? env === "PROD"
                          ? "bg-red-100 text-red-700 border-red-200"
                          : env === "DEV"
                          ? "bg-sky-100 text-sky-700 border-sky-200"
                          : "bg-violet-100 text-violet-700 border-violet-200"
                        : "bg-gray-50 text-gray-400 border-gray-200"
                    }`}
                    data-testid={`filter-env-${env}`}
                  >
                    <input
                      type="checkbox"
                      checked={envFilters.has(env)}
                      onChange={() => toggleEnv(env)}
                      className="sr-only"
                    />
                    {env}
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Board */}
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

      <IssueSidePanel
        issueId={selectedIssueId}
        open={!!selectedIssueId}
        onOpenChange={handlePanelClose}
        onUpdated={fetchIssues}
        users={allUsers}
      />
    </AppLayout>
  );
}
