import React, { useState } from "react";
import { api } from "@/contexts/AuthContext";
import { useProjects } from "@/contexts/ProjectsContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const ISSUE_TYPES = ["INITIATIVE", "DESIGN", "FRONTEND", "BACKEND", "QA", "BUG"] as const;
const PRIORITIES = ["low", "medium", "high", "critical"] as const;

interface CreateIssueModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultProjectId?: string;
  defaultType?: string;
  onCreated?: () => void;
}

export function CreateIssueModal({ open, onOpenChange, defaultProjectId, defaultType, onCreated }: CreateIssueModalProps) {
  const { projects, refreshProjects } = useProjects();
  const [projectId, setProjectId] = useState(defaultProjectId || "");
  const [issueType, setIssueType] = useState<string>(defaultType || "FRONTEND");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [releaseDate, setReleaseDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Sync defaults when modal opens; reset all fields when it closes
  React.useEffect(() => {
    if (open) {
      if (defaultProjectId) setProjectId(defaultProjectId);
      if (defaultType) setIssueType(defaultType);
    } else {
      reset();
    }
  }, [open, defaultProjectId, defaultType]);

  // Initiative child task checkboxes
  const [createDesign, setCreateDesign] = useState(true);
  const [createFrontend, setCreateFrontend] = useState(true);
  const [createBackend, setCreateBackend] = useState(true);
  const [createQa, setCreateQa] = useState(true);

  const isInitiative = issueType === "INITIATIVE";

  const reset = () => {
    setTitle("");
    setDescription("");
    setPriority("medium");
    setReleaseDate("");
    setDueDate("");
    setCreateDesign(true);
    setCreateFrontend(true);
    setCreateBackend(true);
    setCreateQa(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projectId) {
      toast.error("Title and Project are required");
      return;
    }
    if (isInitiative && !releaseDate) {
      toast.error("Release date is required for initiatives");
      return;
    }

    setSubmitting(true);
    try {
      if (isInitiative) {
        await api.post(`/api/projects/${projectId}/initiatives`, {
          title: title.trim(),
          description,
          priority,
          release_date: releaseDate || null,
          create_design: createDesign,
          create_frontend: createFrontend,
          create_backend: createBackend,
          create_qa: createQa,
        });
        toast.success("Initiative created with linked tasks");
      } else {
        await api.post(`/api/projects/${projectId}/issues`, {
          title: title.trim(),
          description,
          issue_type: issueType,
          priority,
          due_date: dueDate || null,
          release_date: releaseDate || null,
        });
        toast.success("Issue created");
      }
      reset();
      onOpenChange(false);
      refreshProjects();
      onCreated?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create issue");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-sm border-black/15 max-w-lg" data-testid="create-issue-modal">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold" style={{ fontFamily: "var(--font-heading)" }}>
            {isInitiative ? "Create Initiative" : "Create Issue"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Project */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
              Project *
            </label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger className="rounded-sm border-black/15" data-testid="create-issue-project-select">
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent className="rounded-sm">
                {projects.map((p) => (
                  <SelectItem key={p.project_id} value={p.project_id}>
                    {p.key} — {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Type */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
              Type
            </label>
            <Select value={issueType} onValueChange={setIssueType}>
              <SelectTrigger className="rounded-sm border-black/15" data-testid="create-issue-type-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-sm">
                {ISSUE_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Title */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
              Title *
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Issue title"
              className="rounded-sm border-black/15"
              data-testid="create-issue-title-input"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
              Description
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add description..."
              rows={3}
              className="rounded-sm border-black/15"
              data-testid="create-issue-description-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Priority */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                Priority
              </label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="rounded-sm border-black/15" data-testid="create-issue-priority-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-sm">
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Release Date (required for initiatives) */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                {isInitiative ? "Release Date *" : "Due Date"}
              </label>
              <Input
                type="date"
                value={isInitiative ? releaseDate : dueDate}
                onChange={(e) => isInitiative ? setReleaseDate(e.target.value) : setDueDate(e.target.value)}
                className="rounded-sm border-black/15"
                data-testid="create-issue-date-input"
              />
            </div>
          </div>

          {/* Initiative child tasks */}
          {isInitiative && (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-2 block">
                Auto-create linked tasks
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "design", label: "Design", checked: createDesign, setter: setCreateDesign },
                  { key: "frontend", label: "Frontend", checked: createFrontend, setter: setCreateFrontend },
                  { key: "backend", label: "Backend", checked: createBackend, setter: setCreateBackend },
                  { key: "qa", label: "QA", checked: createQa, setter: setCreateQa },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 p-2 border border-black/10 rounded-sm cursor-pointer hover:bg-black/[0.03] transition-colors"
                    data-testid={`create-initiative-${item.key}-checkbox`}
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.setter(e.target.checked)}
                      className="rounded-sm accent-black"
                    />
                    <span className="text-xs font-medium">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-black text-white py-2.5 text-sm font-medium rounded-sm hover:bg-black/90 disabled:opacity-50 transition-colors"
            data-testid="create-issue-submit-btn"
          >
            {submitting ? "Creating..." : isInitiative ? "Create Initiative" : "Create Issue"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
