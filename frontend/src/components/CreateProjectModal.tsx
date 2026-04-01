import React, { useState } from "react";
import { api } from "@/contexts/AuthContext";
import { useProjects } from "@/contexts/ProjectsContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface CreateProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateProjectModal({ open, onOpenChange }: CreateProjectModalProps) {
  const { refreshProjects } = useProjects();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !key.trim()) {
      toast.error("Name and Key are required");
      return;
    }
    if (!/^[A-Z]{2,5}$/.test(key)) {
      toast.error("Key must be 2-5 uppercase letters (e.g., AP, MAR)");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/api/projects", {
        name: name.trim(),
        key: key.toUpperCase(),
        description,
      });
      toast.success("Project created");
      setName("");
      setKey("");
      setDescription("");
      onOpenChange(false);
      refreshProjects();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create project");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-sm border-black/15 max-w-md" data-testid="create-project-modal">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold" style={{ fontFamily: "var(--font-heading)" }}>
            Create Project
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
              Project Name *
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Mobile App Redesign"
              className="rounded-sm border-black/15"
              data-testid="create-project-name-input"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
              Key * (2-5 uppercase letters)
            </label>
            <Input
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5))}
              placeholder="e.g., MAR"
              className="rounded-sm border-black/15 font-mono uppercase"
              maxLength={5}
              data-testid="create-project-key-input"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
              Description
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief project description..."
              rows={3}
              className="rounded-sm border-black/15"
              data-testid="create-project-description-input"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-black text-white py-2.5 text-sm font-medium rounded-sm hover:bg-black/90 disabled:opacity-50 transition-colors"
            data-testid="create-project-submit-btn"
          >
            {submitting ? "Creating..." : "Create Project"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
