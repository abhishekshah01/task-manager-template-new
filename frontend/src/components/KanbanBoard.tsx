import React, { useState, useCallback, useRef } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { IssueCard } from "@/components/IssueCard";
import { api } from "@/contexts/AuthContext";
import { toast } from "sonner";

const COLUMNS = [
  { id: "backlog", label: "BACKLOG" },
  { id: "in_progress", label: "IN PROGRESS" },
  { id: "review", label: "REVIEW" },
  { id: "done", label: "DONE" },
];

interface KanbanBoardProps {
  issues: any[];
  onIssueClick: (issue: any) => void;
  onRefresh: (silent?: boolean) => void;
  users?: any[];
}

export function KanbanBoard({ issues, onIssueClick, onRefresh, users }: KanbanBoardProps) {
  const [localIssues, setLocalIssues] = useState<any[]>(issues);
  const justDragged = useRef(false);
  const inFlight = useRef(false);

  React.useEffect(() => {
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    setLocalIssues(issues);
  }, [issues]);

  const getColumnIssues = useCallback(
    (status: string) => localIssues.filter((i) => i.status === status),
    [localIssues]
  );

  const handleDragEnd = useCallback(
    async (result: DropResult) => {
      if (inFlight.current) return;
      const { destination, source, draggableId } = result;
      if (!destination) return;
      if (destination.droppableId === source.droppableId && destination.index === source.index) return;

      const newStatus = destination.droppableId;
      const issueId = draggableId;

      justDragged.current = true;
      inFlight.current = true;
      setLocalIssues((prev) =>
        prev.map((i) =>
          i.issue_id === issueId ? { ...i, status: newStatus, order: destination.index } : i
        )
      );

      try {
        await api.put(`/api/issues/${issueId}/status`, {
          status: newStatus,
          order: destination.index,
        });
      } catch {
        justDragged.current = false;
        setLocalIssues(issues);
        onRefresh(true);
        toast.error("Failed to update issue status");
      } finally {
        inFlight.current = false;
      }
    },
    [issues, onRefresh]
  );

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div
        className="grid grid-cols-4 gap-0 h-full overflow-hidden border-t border-black/10"
        data-testid="kanban-board"
      >
        {COLUMNS.map((col) => {
          const colIssues = getColumnIssues(col.id);
          return (
            <div
              key={col.id}
              className="border-r border-black/10 bg-[#FAFAFA] flex flex-col h-full last:border-r-0"
            >
              <div className="p-4 border-b border-black/10 bg-white sticky top-0 z-10 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-500">
                  {col.label}
                </span>
                <span className="text-[10px] font-mono font-bold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-sm">
                  {colIssues.length}
                </span>
              </div>

              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`p-3 flex flex-col gap-2.5 overflow-y-auto flex-1 kanban-column transition-colors ${
                      snapshot.isDraggingOver ? "bg-black/[0.03]" : ""
                    }`}
                    data-testid={`kanban-column-${col.id}`}
                  >
                    {colIssues.map((issue, index) => (
                      <Draggable
                        key={issue.issue_id}
                        draggableId={issue.issue_id}
                        index={index}
                      >
                        {(dragProvided, dragSnapshot) => (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                          >
                            <IssueCard
                              issue={issue}
                              onClick={() => onIssueClick(issue)}
                              isDragging={dragSnapshot.isDragging}
                              users={users}
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}
