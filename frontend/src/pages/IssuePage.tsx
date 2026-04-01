import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { IssueSidePanel } from "@/components/IssueSidePanel";
import { api } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { isPastDate, formatDateFull } from "@/lib/dateUtils";
import { ArrowLeft, ExternalLink, Layers, Palette, Monitor, Server, Bug } from "lucide-react";
import { TYPE_STYLES, BOARD_MAP } from "@/constants/issueStyles";

const STATUS_LABELS: Record<string, string> = {
  backlog: "Backlog",
  in_progress: "In Progress",
  review: "Review",
  done: "Done",
};

const STATUS_COLORS: Record<string, string> = {
  backlog: "bg-gray-400",
  in_progress: "bg-blue-500",
  review: "bg-amber-500",
  done: "bg-green-500",
};

const PRIORITY_STYLES: Record<string, { label: string; color: string }> = {
  critical: { label: "Critical", color: "bg-red-500" },
  high: { label: "High", color: "bg-orange-500" },
  medium: { label: "Medium", color: "bg-yellow-500" },
  low: { label: "Low", color: "bg-blue-400" },
};

const BOARD_ICONS: Record<string, React.ElementType> = {
  initiatives: Layers,
  design: Palette,
  frontend: Monitor,
  backend: Server,
  bugs: Bug,
};

export default function IssuePage() {
  const { issueKey } = useParams<{ issueKey: string }>();
  const navigate = useNavigate();
  const [issue, setIssue] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIssue = () => {
    if (!issueKey) return;
    setLoading(true);
    setError(null);
    api
      .get(`/api/issues/by-key/${issueKey.toUpperCase()}`)
      .then((r) => {
        setIssue(r.data);
        return api.get(`/api/issues/${r.data.issue_id}/comments`);
      })
      .then((r) => setComments(r.data))
      .catch((err) => {
        const msg = err?.response?.data?.detail || "Issue not found";
        setError(msg);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchIssue();
  }, [issueKey]);

  const projectKey = issueKey?.split("-")[0] || "";
  const boardType = issue ? BOARD_MAP[issue.issue_type] || "initiatives" : "";

  return (
    <AppLayout>
      <div className="flex flex-col h-full" data-testid="issue-page">
        {/* Breadcrumb bar */}
        <div className="border-b border-black/10 bg-white px-6 py-3 flex items-center gap-3 flex-shrink-0">
          <button
            onClick={() => navigate(-1)}
            className="p-1.5 hover:bg-black/5 rounded-sm transition-colors"
            data-testid="issue-page-back-btn"
          >
            <ArrowLeft className="w-4 h-4 text-gray-500" />
          </button>
          {issue && (
            <>
              <button
                onClick={() => navigate(`/project/${projectKey}/${boardType}`)}
                className="text-xs text-gray-500 hover:text-black transition-colors font-medium"
                data-testid="issue-page-project-link"
              >
                {projectKey}
              </button>
              <span className="text-xs text-gray-300">/</span>
              <button
                onClick={() => navigate(`/project/${projectKey}/${boardType}`)}
                className="text-xs text-gray-500 hover:text-black transition-colors font-medium capitalize"
                data-testid="issue-page-board-link"
              >
                {boardType}
              </button>
              <span className="text-xs text-gray-300">/</span>
              <span className="text-xs font-mono font-bold text-black">{issue.issue_key}</span>
            </>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <p className="text-gray-500 text-sm">{error}</p>
            <button
              onClick={() => navigate("/dashboard")}
              className="text-xs font-medium bg-black text-white px-4 py-2 rounded-sm hover:bg-black/90"
              data-testid="issue-page-go-dashboard"
            >
              Go to Dashboard
            </button>
          </div>
        ) : issue ? (
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto p-6 md:p-8">
              {/* Header */}
              <div className="mb-6">
                <div className="flex items-center gap-2.5 mb-3">
                  <span className="text-xs font-mono font-bold text-gray-500 tracking-wide">
                    {issue.issue_key}
                  </span>
                  <span
                    className={cn(
                      "text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border tracking-wider",
                      TYPE_STYLES[issue.issue_type]
                    )}
                  >
                    {issue.issue_type}
                  </span>
                </div>
                <h1
                  className="text-2xl sm:text-3xl font-black tracking-tighter"
                  style={{ fontFamily: "var(--font-heading)" }}
                  data-testid="issue-page-title"
                >
                  {issue.title}
                </h1>
              </div>

              {/* Parent link */}
              {issue.parent_issue && (
                <button
                  onClick={() => navigate(`/issue/${issue.parent_issue.issue_key}`)}
                  className="flex items-center gap-1.5 mb-6 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                  data-testid="issue-page-parent-link"
                >
                  <Layers className="w-3 h-3" />
                  Go to Initiative: {issue.parent_issue.issue_key} — {issue.parent_issue.title}
                </button>
              )}

              {/* Metadata grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8 p-4 border border-black/10 rounded-sm bg-gray-50/50">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 block mb-1">
                    Status
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className={cn("w-2 h-2 rounded-full", STATUS_COLORS[issue.status])} />
                    <span className="text-sm font-medium">{STATUS_LABELS[issue.status] || issue.status}</span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 block mb-1">
                    Priority
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className={cn("w-2 h-2 rounded-full", PRIORITY_STYLES[issue.priority]?.color)} />
                    <span className="text-sm font-medium">{PRIORITY_STYLES[issue.priority]?.label || issue.priority}</span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 block mb-1">
                    Due Date
                  </span>
                  <span className={cn(
                    "text-sm font-medium",
                    isPastDate(issue.due_date) && "text-red-600 font-bold"
                  )}>
                    {issue.due_date ? formatDateFull(issue.due_date) : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 block mb-1">
                    Release Date
                  </span>
                  <span className={cn(
                    "text-sm font-medium",
                    isPastDate(issue.release_date) && "text-red-600 font-bold"
                  )}>
                    {issue.release_date ? formatDateFull(issue.release_date) : "—"}
                  </span>
                </div>
              </div>

              {/* Open on board button */}
              <div className="mb-8">
                <button
                  onClick={() => navigate(`/project/${projectKey}/${boardType}?issue=${issue.issue_id}`)}
                  className="flex items-center gap-2 text-xs font-medium text-gray-500 hover:text-black border border-black/10 rounded-sm px-3 py-2 hover:bg-black/[0.03] transition-colors"
                  data-testid="issue-page-open-on-board"
                >
                  {BOARD_ICONS[boardType] && React.createElement(BOARD_ICONS[boardType], { className: "w-3.5 h-3.5" })}
                  Open on {boardType} board
                  <ExternalLink className="w-3 h-3 ml-1" />
                </button>
              </div>

              {/* Description */}
              <div className="mb-8">
                <h2
                  className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-3"
                >
                  Description
                </h2>
                <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap" data-testid="issue-page-description">
                  {issue.description || "No description provided."}
                </div>
              </div>

              {/* Child issues (initiatives) */}
              {issue.issue_type === "INITIATIVE" && issue.children && issue.children.length > 0 && (
                <div className="mb-8">
                  <h2 className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-3">
                    Linked Tasks ({issue.children.length})
                  </h2>
                  <div className="space-y-1.5">
                    {issue.children.map((child: any) => (
                      <button
                        key={child.issue_id}
                        onClick={() => navigate(`/issue/${child.issue_key}`)}
                        className="w-full flex items-center gap-2.5 p-3 border border-black/10 rounded-sm hover:bg-black/[0.03] transition-colors"
                        data-testid={`issue-page-child-${child.issue_key}`}
                      >
                        <span
                          className={cn(
                            "text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border tracking-wider flex-shrink-0",
                            TYPE_STYLES[child.issue_type]
                          )}
                        >
                          {child.issue_type}
                        </span>
                        <span className="text-xs font-mono font-bold text-gray-500">
                          {child.issue_key}
                        </span>
                        <span className="text-sm truncate flex-1 text-left">{child.title}</span>
                        <div className="flex items-center gap-1.5">
                          <div className={cn("w-2 h-2 rounded-full", STATUS_COLORS[child.status])} />
                          <span className="text-[10px] text-gray-400">{STATUS_LABELS[child.status]}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Comments */}
              <div>
                <h2 className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-3">
                  Comments ({comments.length})
                </h2>
                {comments.length > 0 ? (
                  <div className="space-y-4">
                    {comments.map((c: any) => (
                      <div key={c.comment_id} className="border-l-2 border-black/10 pl-4">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-6 h-6 rounded-full bg-black/10 flex items-center justify-center text-[10px] font-bold text-gray-500">
                            {c.user_name?.charAt(0)?.toUpperCase() || "U"}
                          </div>
                          <span className="text-sm font-semibold">{c.user_name}</span>
                          <span className="text-[10px] text-gray-400">
                            {new Date(c.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 leading-relaxed">{c.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">No comments yet.</p>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AppLayout>
  );
}
