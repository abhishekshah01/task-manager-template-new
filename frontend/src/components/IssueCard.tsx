import React from "react";
import { cn } from "@/lib/utils";
import { isPastDate, formatDate } from "@/lib/dateUtils";
import { TYPE_STYLES } from "@/constants/issueStyles";

interface IssueCardProps {
  issue: any;
  onClick: () => void;
  isDragging?: boolean;
  users?: any[];
}

const PRIORITY_STYLES: Record<string, { label: string; color: string }> = {
  critical: { label: "Critical", color: "bg-red-500" },
  high: { label: "High", color: "bg-orange-500" },
  medium: { label: "Medium", color: "bg-yellow-500" },
  low: { label: "Low", color: "bg-blue-400" },
};

const ENV_STYLES: Record<string, string> = {
  PROD: "bg-red-100 text-red-700 border-red-200",
  DEV: "bg-sky-100 text-sky-700 border-sky-200",
  EPH: "bg-violet-100 text-violet-700 border-violet-200",
};

const TEAM_TYPE_MAP: Record<string, string> = {
  DESIGN: "DESIGN",
  FRONTEND: "FRONTEND",
  BACKEND: "BACKEND",
  QA: "QA",
};

function getUserInitial(userId: string | null | undefined, users?: any[]): string {
  if (!userId || !users) return "";
  const u = users.find((u) => u.user_id === userId);
  return u?.name?.charAt(0)?.toUpperCase() || "?";
}

function getUserName(userId: string | null | undefined, users?: any[]): string {
  if (!userId || !users) return "";
  const u = users.find((u) => u.user_id === userId);
  return u?.name || "";
}

export function IssueCard({ issue, onClick, isDragging, users }: IssueCardProps) {
  const priority = PRIORITY_STYLES[issue.priority] || PRIORITY_STYLES.medium;
  const isInitiative = issue.issue_type === "INITIATIVE";

  // For initiatives: collect child task owners
  const childOwners: { type: string; assignee_id: string | null; name: string; initial: string }[] = [];
  if (isInitiative && issue.children && users) {
    for (const child of issue.children) {
      childOwners.push({
        type: child.issue_type,
        assignee_id: child.assignee_id,
        name: getUserName(child.assignee_id, users),
        initial: getUserInitial(child.assignee_id, users),
      });
    }
  }

  return (
    <div
      onClick={onClick}
      className={cn(
        "issue-card bg-white border border-black/12 p-3.5 flex flex-col gap-2.5 cursor-pointer rounded-sm",
        isDragging && "issue-card-dragging"
      )}
      data-testid={`issue-card-${issue.issue_key}`}
    >
      {/* Top row: key + type badge + env badge */}
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] font-mono font-bold text-gray-500 tracking-wide">
          {issue.issue_key}
        </span>
        <div className="flex items-center gap-1">
          {issue.environment && (
            <span
              className={cn(
                "text-[8px] font-bold uppercase px-1 py-0.5 rounded-full border tracking-wider",
                ENV_STYLES[issue.environment] || "bg-gray-100 text-gray-500 border-gray-200"
              )}
            >
              {issue.environment}
            </span>
          )}
          <span
            className={cn(
              "text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border tracking-wider",
              TYPE_STYLES[issue.issue_type] || "bg-gray-100 text-gray-500 border-gray-200"
            )}
          >
            {issue.issue_type}
          </span>
        </div>
      </div>

      {/* Title */}
      <p className="text-sm font-medium leading-snug text-gray-900 line-clamp-2">
        {issue.title}
      </p>

      {/* Initiative owners row */}
      {isInitiative && childOwners.length > 0 && (
        <div className="flex items-center gap-1 flex-wrap">
          {childOwners.map((owner, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1 bg-gray-50 border border-black/8 rounded-sm px-1.5 py-0.5"
              title={`${owner.type}: ${owner.name || "Unassigned"}`}
            >
              <span className="text-[8px] font-bold text-gray-400 uppercase">
                {owner.type.slice(0, 2)}
              </span>
              {owner.assignee_id ? (
                <div className="w-4 h-4 rounded-full bg-black/10 flex items-center justify-center text-[7px] font-bold text-gray-600">
                  {owner.initial}
                </div>
              ) : (
                <div className="w-4 h-4 rounded-full border border-dashed border-gray-300" />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Bottom row: priority + assignee + due date */}
      <div className="flex items-center gap-2 mt-auto">
        {/* Priority */}
        <div className="flex items-center gap-1">
          <div className={cn("w-2 h-2 rounded-full", priority.color)} />
          <span className="text-[10px] text-gray-500 font-medium">{priority.label}</span>
        </div>

        {/* Due date with red-if-past */}
        {issue.due_date && (
          <span
            className={cn(
              "text-[10px] font-mono ml-auto",
              isPastDate(issue.due_date) ? "text-red-600 font-bold" : "text-gray-400"
            )}
          >
            {formatDate(issue.due_date)}
          </span>
        )}

        {/* Assignee avatar (for non-initiatives) */}
        {!isInitiative && issue.assignee_id && (
          <div
            className="w-5 h-5 rounded-full bg-black/10 flex items-center justify-center text-[8px] font-bold text-gray-500 flex-shrink-0"
            title={getUserName(issue.assignee_id, users)}
          >
            {getUserInitial(issue.assignee_id, users) || "A"}
          </div>
        )}
      </div>
    </div>
  );
}
