import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/contexts/AuthContext";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ExternalLink, Send, Layers } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { isPastDate } from "@/lib/dateUtils";
import { TYPE_STYLES, BOARD_MAP } from "@/constants/issueStyles";

const ENV_STYLES: Record<string, string> = {
  PROD: "bg-red-100 text-red-700 border-red-200",
  DEV: "bg-sky-100 text-sky-700 border-sky-200",
  EPH: "bg-violet-100 text-violet-700 border-violet-200",
};

const STATUS_OPTIONS = [
  { value: "backlog", label: "Backlog" },
  { value: "in_progress", label: "In Progress" },
  { value: "review", label: "Review" },
  { value: "done", label: "Done" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const ENV_OPTIONS = [
  { value: "EPH", label: "EPH" },
  { value: "DEV", label: "DEV" },
  { value: "PROD", label: "PROD" },
];

interface IssueSidePanelProps {
  issueId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
  users?: any[];
}

export function IssueSidePanel({ issueId, open, onOpenChange, onUpdated, users }: IssueSidePanelProps) {
  const navigate = useNavigate();
  const [issue, setIssue] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState("");
  const [descriptionValue, setDescriptionValue] = useState("");
  const [editingDesc, setEditingDesc] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!issueId || !open) return;
    setLoading(true);
    Promise.all([
      api.get(`/api/issues/${issueId}`),
      api.get(`/api/issues/${issueId}/comments`),
    ])
      .then(([issueRes, commentsRes]) => {
        setIssue(issueRes.data);
        setTitleValue(issueRes.data.title);
        setDescriptionValue(issueRes.data.description || "");
        setComments(commentsRes.data);
      })
      .catch(() => toast.error("Failed to load issue"))
      .finally(() => setLoading(false));
  }, [issueId, open]);

  const updateField = async (field: string, value: any) => {
    if (!issueId) return;
    try {
      const res = await api.put(`/api/issues/${issueId}`, { [field]: value });
      setIssue(res.data);
      onUpdated();
    } catch {
      toast.error("Failed to update");
    }
  };

  const saveTitle = () => {
    if (titleValue.trim() && titleValue !== issue?.title) {
      updateField("title", titleValue.trim());
    }
    setEditingTitle(false);
  };

  const saveDescription = () => {
    if (descriptionValue !== issue?.description) {
      updateField("description", descriptionValue);
    }
    setEditingDesc(false);
  };

  const addComment = async () => {
    if (!newComment.trim() || !issueId) return;
    try {
      const res = await api.post(`/api/issues/${issueId}/comments`, {
        content: newComment.trim(),
      });
      setComments((prev) => [...prev, res.data]);
      setNewComment("");
    } catch {
      toast.error("Failed to add comment");
    }
  };

  const getUserName = (uid: string | null) => {
    if (!uid || !users) return "Unassigned";
    const u = users.find((u: any) => u.user_id === uid);
    return u?.name || "Unknown";
  };

  if (!open) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[540px] p-0 rounded-none border-l border-black/10 overflow-y-auto"
        data-testid="issue-side-panel"
      >
        <SheetTitle className="sr-only">Issue Details</SheetTitle>
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
          </div>
        ) : issue ? (
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-5 border-b border-black/10">
              <div className="flex items-center gap-2 mb-3">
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
                {issue.environment && (
                  <span
                    className={cn(
                      "text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border tracking-wider",
                      ENV_STYLES[issue.environment]
                    )}
                  >
                    {issue.environment}
                  </span>
                )}
              </div>

              {editingTitle ? (
                <Input
                  value={titleValue}
                  onChange={(e) => setTitleValue(e.target.value)}
                  onBlur={saveTitle}
                  onKeyDown={(e) => e.key === "Enter" && saveTitle()}
                  autoFocus
                  className="text-lg font-bold border-black/20 rounded-sm"
                  data-testid="issue-title-input"
                />
              ) : (
                <h2
                  onClick={() => setEditingTitle(true)}
                  className="text-lg font-bold cursor-pointer hover:bg-black/5 px-1 py-0.5 -mx-1 rounded-sm transition-colors"
                  data-testid="issue-title"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  {issue.title}
                </h2>
              )}

              {issue.parent_issue && (
                <button
                  onClick={() => {
                    onOpenChange(false);
                    const pk = issue.parent_issue.issue_key.split("-")[0];
                    navigate(`/project/${pk}/initiatives?issue=${issue.parent_issue.issue_id}`);
                  }}
                  className="flex items-center gap-1.5 mt-2 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                  data-testid="go-to-initiative-btn"
                >
                  <Layers className="w-3 h-3" />
                  Go to Initiative: {issue.parent_issue.issue_key}
                </button>
              )}
            </div>

            {/* Fields */}
            <div className="p-5 border-b border-black/10 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                    Status
                  </label>
                  <Select value={issue.status} onValueChange={(v) => updateField("status", v)}>
                    <SelectTrigger className="h-8 text-xs rounded-sm border-black/15" data-testid="issue-status-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-sm">
                      {STATUS_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                    Priority
                  </label>
                  <Select value={issue.priority} onValueChange={(v) => updateField("priority", v)}>
                    <SelectTrigger className="h-8 text-xs rounded-sm border-black/15" data-testid="issue-priority-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-sm">
                      {PRIORITY_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                    Due Date
                  </label>
                  <Input
                    type="date"
                    value={issue.due_date || ""}
                    onChange={(e) => updateField("due_date", e.target.value || null)}
                    className={cn(
                      "h-8 text-xs rounded-sm border-black/15",
                      isPastDate(issue.due_date) && "text-red-600 font-bold border-red-300"
                    )}
                    data-testid="issue-due-date-input"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                    Release Date
                  </label>
                  <Input
                    type="date"
                    value={issue.release_date || ""}
                    onChange={(e) => updateField("release_date", e.target.value || null)}
                    className={cn(
                      "h-8 text-xs rounded-sm border-black/15",
                      isPastDate(issue.release_date) && "text-red-600 font-bold border-red-300"
                    )}
                    data-testid="issue-release-date-input"
                  />
                </div>

                {/* Environment for bugs */}
                {issue.issue_type === "BUG" && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                      Environment
                    </label>
                    <Select
                      value={issue.environment || ""}
                      onValueChange={(v) => updateField("environment", v)}
                    >
                      <SelectTrigger className="h-8 text-xs rounded-sm border-black/15" data-testid="issue-env-select">
                        <SelectValue placeholder="Select env" />
                      </SelectTrigger>
                      <SelectContent className="rounded-sm">
                        {ENV_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Assignee */}
                {!issue.issue_type?.startsWith("INIT") && users && users.length > 0 && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                      Assignee
                    </label>
                    <Select
                      value={issue.assignee_id || "_none"}
                      onValueChange={(v) => updateField("assignee_id", v === "_none" ? null : v)}
                    >
                      <SelectTrigger className="h-8 text-xs rounded-sm border-black/15" data-testid="issue-assignee-select">
                        <SelectValue placeholder="Unassigned" />
                      </SelectTrigger>
                      <SelectContent className="rounded-sm">
                        <SelectItem value="_none" className="text-xs">Unassigned</SelectItem>
                        {users.map((u: any) => (
                          <SelectItem key={u.user_id} value={u.user_id} className="text-xs">
                            {u.name}{u.team ? ` (${u.team})` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>

            {/* Initiative: Team Owners */}
            {issue.issue_type === "INITIATIVE" && issue.children && issue.children.length > 0 && users && (
              <div className="p-5 border-b border-black/10">
                <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-3 block">
                  Team Owners
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {issue.children.map((child: any) => (
                    <div
                      key={child.issue_id}
                      className="flex items-center gap-2 p-2 border border-black/8 rounded-sm bg-gray-50/50"
                    >
                      <span
                        className={cn(
                          "text-[8px] font-bold uppercase px-1 py-0.5 rounded-full border tracking-wider flex-shrink-0",
                          TYPE_STYLES[child.issue_type]
                        )}
                      >
                        {child.issue_type}
                      </span>
                      {child.assignee_id ? (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <div className="w-5 h-5 rounded-full bg-black/10 flex items-center justify-center text-[9px] font-bold text-gray-600 flex-shrink-0">
                            {getUserName(child.assignee_id).charAt(0)}
                          </div>
                          <span className="text-xs truncate">{getUserName(child.assignee_id)}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 italic">Unassigned</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            <div className="p-5 border-b border-black/10">
              <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-2 block">
                Description
              </label>
              {editingDesc ? (
                <Textarea
                  value={descriptionValue}
                  onChange={(e) => setDescriptionValue(e.target.value)}
                  onBlur={saveDescription}
                  rows={4}
                  autoFocus
                  className="text-sm rounded-sm border-black/15"
                  data-testid="issue-description-textarea"
                />
              ) : (
                <div
                  onClick={() => setEditingDesc(true)}
                  className="text-sm text-gray-600 min-h-[60px] cursor-pointer hover:bg-black/[0.03] p-2 -m-2 rounded-sm transition-colors whitespace-pre-wrap"
                  data-testid="issue-description"
                >
                  {issue.description || "Click to add description..."}
                </div>
              )}
            </div>

            {/* Child issues (for initiatives) — navigable */}
            {issue.issue_type === "INITIATIVE" && issue.children && issue.children.length > 0 && (
              <div className="p-5 border-b border-black/10">
                <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-3 block">
                  Linked Tasks
                </label>
                <div className="space-y-1.5">
                  {issue.children.map((child: any) => (
                    <button
                      key={child.issue_id}
                      onClick={() => {
                        onOpenChange(false);
                        const pk = child.issue_key.split("-")[0];
                        const board = BOARD_MAP[child.issue_type] || "initiatives";
                        navigate(`/project/${pk}/${board}?issue=${child.issue_id}`);
                      }}
                      className="w-full flex items-center gap-2.5 p-2.5 border border-black/10 rounded-sm hover:bg-black/[0.03] transition-colors"
                      data-testid={`child-issue-${child.issue_key}`}
                    >
                      <span
                        className={cn(
                          "text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border tracking-wider flex-shrink-0",
                          TYPE_STYLES[child.issue_type]
                        )}
                      >
                        {child.issue_type}
                      </span>
                      <span className="text-xs font-mono font-bold text-gray-500">{child.issue_key}</span>
                      <span className="text-xs truncate flex-1 text-left">{child.title}</span>
                      <StatusDot status={child.status} />
                      <ExternalLink className="w-3 h-3 text-gray-400 flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Comments */}
            <div className="p-5 flex-1">
              <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-3 block">
                Comments ({comments.length})
              </label>

              {comments.length > 0 && (
                <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
                  {comments.map((c) => (
                    <div key={c.comment_id} className="border-l-2 border-black/10 pl-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold">{c.user_name}</span>
                        <span className="text-[10px] text-gray-400">
                          {new Date(c.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600 leading-relaxed">
                        <CommentContent content={c.content} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <MentionCommentInput
                users={users || []}
                value={newComment}
                onChange={setNewComment}
                onSubmit={addComment}
              />
            </div>
          </div>
        ) : (
          <div className="p-5 text-center text-gray-400 text-sm">Issue not found</div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    backlog: "bg-gray-400",
    in_progress: "bg-blue-500",
    review: "bg-amber-500",
    done: "bg-green-500",
  };
  return <div className={cn("w-2 h-2 rounded-full flex-shrink-0", colors[status] || "bg-gray-300")} />;
}


/**
 * Renders comment content with @mentions as styled tags.
 * Mention format in stored content: @[Full Name](user_id)
 */
function CommentContent({ content }: { content: string }) {
  // Split by mention pattern, keeping delimiters
  const parts = content.split(/(@\[[^\]]+\]\([^)]+\))/g);

  return (
    <span>
      {parts.map((part, i) => {
        const match = part.match(/^@\[([^\]]+)\]\(([^)]+)\)$/);
        if (match) {
          const [, name] = match;
          return (
            <span
              key={i}
              className="inline-flex items-center px-1.5 py-0.5 mx-0.5 bg-blue-100 text-blue-700 text-[11px] font-semibold rounded-full border border-blue-200 whitespace-nowrap"
              data-testid={`mention-tag-${i}`}
            >
              @{name}
            </span>
          );
        }
        // Render normal text — preserve whitespace between mentions
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
}


/**
 * Comment input with @mention autocomplete.
 * When user types @, a dropdown appears to select a user.
 * Selected user is inserted as @[Full Name](user_id).
 */
function MentionCommentInput({
  users,
  value,
  onChange,
  onSubmit,
}: {
  users: any[];
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
}) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [cursorPos, setCursorPos] = useState(0);
  const [mentionStartIdx, setMentionStartIdx] = useState(-1);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  const filteredUsers = users.filter((u: any) =>
    u.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newVal = e.target.value;
      const pos = e.target.selectionStart || 0;
      onChange(newVal);
      setCursorPos(pos);

      // Check if we're in a mention context
      const textBefore = newVal.slice(0, pos);
      const lastAt = textBefore.lastIndexOf("@");

      if (lastAt !== -1) {
        const afterAt = textBefore.slice(lastAt + 1);
        // Only show suggestions if @ isn't inside a completed mention
        const beforeAt = textBefore.slice(0, lastAt);
        const unclosedBracket = afterAt.includes("[") && !afterAt.includes(")");
        if (!unclosedBracket && !afterAt.includes("]")) {
          setShowSuggestions(true);
          setMentionStartIdx(lastAt);
          setSearchTerm(afterAt);
          setSelectedIdx(0);
          return;
        }
      }
      setShowSuggestions(false);
    },
    [onChange]
  );

  const insertMention = useCallback(
    (user: any) => {
      const before = value.slice(0, mentionStartIdx);
      const after = value.slice(cursorPos);
      const mention = `@[${user.name}](${user.user_id})`;
      // Add a space after mention for proper spacing
      const newVal = before + mention + " " + after;
      onChange(newVal);
      setShowSuggestions(false);
      setSearchTerm("");

      // Focus back on input
      setTimeout(() => {
        if (inputRef.current) {
          const newPos = before.length + mention.length + 1;
          inputRef.current.focus();
          inputRef.current.setSelectionRange(newPos, newPos);
        }
      }, 0);
    },
    [value, mentionStartIdx, cursorPos, onChange]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions && filteredUsers.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((prev) => Math.min(prev + 1, filteredUsers.length - 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((prev) => Math.max(prev - 1, 0));
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        insertMention(filteredUsers[selectedIdx]);
        return;
      }
      if (e.key === "Escape") {
        setShowSuggestions(false);
        return;
      }
    }
    if (e.key === "Enter" && !showSuggestions) {
      onSubmit();
    }
  };

  // Render the display version of the input value (with styled mentions)
  const getDisplayValue = () => {
    // For the input, show raw text — the mentions are visible in the comments list
    return value;
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              // Delay to allow click on suggestion
              setTimeout(() => setShowSuggestions(false), 200);
            }}
            placeholder="Add a comment... (type @ to mention)"
            className="w-full h-9 px-3 text-xs rounded-sm border border-black/15 focus:outline-none focus:ring-1 focus:ring-black/20 transition-colors"
            data-testid="comment-input"
          />

          {/* Mention suggestions dropdown */}
          {showSuggestions && filteredUsers.length > 0 && (
            <div
              ref={suggestionsRef}
              className="absolute bottom-full left-0 right-0 mb-1 bg-white border border-black/15 rounded-sm shadow-lg z-50 max-h-40 overflow-y-auto"
              data-testid="mention-suggestions"
            >
              {filteredUsers.map((user: any, idx: number) => (
                <button
                  key={user.user_id}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insertMention(user);
                  }}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 text-left transition-colors",
                    idx === selectedIdx ? "bg-black/5" : "hover:bg-black/[0.03]"
                  )}
                  data-testid={`mention-option-${user.user_id}`}
                >
                  <div className="w-5 h-5 rounded-full bg-black/10 flex items-center justify-center text-[9px] font-bold text-gray-600 flex-shrink-0">
                    {user.name?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-medium block truncate">{user.name}</span>
                    {user.team && (
                      <span className="text-[10px] text-gray-400">{user.team}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={onSubmit}
          disabled={!value.trim()}
          className="p-2 bg-black text-white rounded-sm hover:bg-black/90 disabled:opacity-30 transition-colors"
          data-testid="comment-submit-btn"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
