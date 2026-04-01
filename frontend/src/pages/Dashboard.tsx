import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { api } from "@/contexts/AuthContext";
import { useProjects } from "@/contexts/ProjectsContext";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { TYPE_STYLES, BOARD_MAP } from "@/constants/issueStyles";
import {
  FolderOpen,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

export default function Dashboard() {
  const navigate = useNavigate();
  const { projects } = useProjects();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/api/dashboard")
      .then((r) => setStats(r.data))
      .catch(() => { toast.error("Failed to load dashboard data"); })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppLayout>
      <div className="p-6 md:p-8 max-w-6xl" data-testid="dashboard-page">
        {/* Header */}
        <div className="mb-8">
          <h1
            className="text-3xl sm:text-4xl font-black tracking-tighter"
            style={{ fontFamily: "var(--font-heading)" }}
            data-testid="dashboard-title"
          >
            Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-1">Overview of your projects and issues</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
          </div>
        ) : stats ? (
          <>
            {/* Stats cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
              <StatCard
                label="Total Issues"
                value={stats.total_issues}
                icon={<TrendingUp className="w-4 h-4" />}
                testId="stat-total"
              />
              <StatCard
                label="Backlog"
                value={stats.backlog}
                icon={<Clock className="w-4 h-4" />}
                testId="stat-backlog"
              />
              <StatCard
                label="In Progress"
                value={stats.in_progress}
                icon={<AlertCircle className="w-4 h-4 text-blue-500" />}
                testId="stat-in-progress"
              />
              <StatCard
                label="Review"
                value={stats.review}
                icon={<AlertCircle className="w-4 h-4 text-amber-500" />}
                testId="stat-review"
              />
              <StatCard
                label="Done"
                value={stats.done}
                icon={<CheckCircle2 className="w-4 h-4 text-green-500" />}
                testId="stat-done"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Projects */}
              <div>
                <h2
                  className="text-sm font-bold uppercase tracking-[0.15em] text-gray-400 mb-4"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  Projects
                </h2>
                <div className="space-y-2">
                  {(stats.projects || []).map((p: any) => (
                    <button
                      key={p.project_id}
                      onClick={() => navigate(`/project/${p.key}/initiatives`)}
                      className="w-full flex items-center gap-3 p-4 border border-black/10 rounded-sm hover:bg-black/[0.02] transition-colors group"
                      data-testid={`project-card-${p.key}`}
                    >
                      <div className="w-10 h-10 bg-black/5 rounded-sm flex items-center justify-center">
                        <FolderOpen className="w-5 h-5 text-gray-500" />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{p.name}</span>
                          <span className="text-[10px] font-mono font-bold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-sm">
                            {p.key}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">{p.issue_count} issues</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition-colors" />
                    </button>
                  ))}
                  {(!stats.projects || stats.projects.length === 0) && (
                    <p className="text-sm text-gray-400 text-center py-8">No projects yet. Create one to get started.</p>
                  )}
                </div>
              </div>

              {/* Recent Issues */}
              <div>
                <h2
                  className="text-sm font-bold uppercase tracking-[0.15em] text-gray-400 mb-4"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  Recent Issues
                </h2>
                <div className="space-y-1">
                  {(stats.recent_issues || []).map((issue: any) => (
                    <button
                      key={issue.issue_id}
                      onClick={() => {
                        const pk = issue.issue_key.split("-")[0];
                        const board = BOARD_MAP[issue.issue_type] || "initiatives";
                        navigate(`/project/${pk}/${board}?issue=${issue.issue_id}`);
                      }}
                      className="w-full flex items-center gap-2.5 p-2.5 rounded-sm hover:bg-black/[0.03] transition-colors"
                      data-testid={`recent-issue-${issue.issue_key}`}
                    >
                      <span className="text-[10px] font-mono font-bold text-gray-400 w-14 flex-shrink-0 text-left">
                        {issue.issue_key}
                      </span>
                      <span
                        className={cn(
                          "text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full border tracking-wider flex-shrink-0",
                          TYPE_STYLES[issue.issue_type]
                        )}
                      >
                        {issue.issue_type}
                      </span>
                      <span className="text-xs truncate flex-1 text-left">{issue.title}</span>
                      <StatusBadge status={issue.status} />
                    </button>
                  ))}
                  {(!stats.recent_issues || stats.recent_issues.length === 0) && (
                    <p className="text-sm text-gray-400 text-center py-8">No recent issues.</p>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <p className="text-gray-400 text-center py-12">Failed to load dashboard data.</p>
        )}
      </div>
    </AppLayout>
  );
}

function StatCard({ label, value, icon, testId }: { label: string; value: number; icon: React.ReactNode; testId: string }) {
  return (
    <div
      className="border border-black/10 rounded-sm p-4 flex flex-col gap-1"
      data-testid={testId}
    >
      <div className="flex items-center gap-1.5 text-gray-400">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-[0.15em]">{label}</span>
      </div>
      <span className="text-2xl font-black tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
        {value}
      </span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    backlog: "bg-gray-100 text-gray-600",
    in_progress: "bg-blue-50 text-blue-700",
    review: "bg-amber-50 text-amber-700",
    done: "bg-green-50 text-green-700",
  };
  const labels: Record<string, string> = {
    backlog: "Backlog",
    in_progress: "In Progress",
    review: "Review",
    done: "Done",
  };
  return (
    <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded-sm flex-shrink-0", styles[status] || styles.backlog)}>
      {labels[status] || status}
    </span>
  );
}
