import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useProjects } from "@/contexts/ProjectsContext";
import {
  LayoutDashboard,
  ChevronDown,
  ChevronRight,
  Plus,
  Layers,
  Palette,
  Monitor,
  Server,
  Bug,
  FolderOpen,
  LogOut,
  Globe,
  Settings2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const BOARD_ICONS: Record<string, React.ElementType> = {
  initiatives: Layers,
  design: Palette,
  frontend: Monitor,
  backend: Server,
  bugs: Bug,
};

const BOARD_LABELS: Record<string, string> = {
  initiatives: "Initiatives",
  design: "Design",
  frontend: "Frontend",
  backend: "Backend",
  bugs: "Bugs",
};

interface SidebarProps {
  onClose: () => void;
  onCreateProject: () => void;
}

export function Sidebar({ onClose, onCreateProject }: SidebarProps) {
  const { user, logout } = useAuth();
  const { projects } = useProjects();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  const toggleProject = (key: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const goTo = (path: string) => {
    navigate(path);
    onClose();
  };

  const isActive = (path: string) => location.pathname === path;
  const isBoardActive = (key: string, board: string) =>
    location.pathname === `/project/${key}/${board}`;

  return (
    <div
      className="w-64 border-r border-black/10 bg-white h-full flex flex-col"
      data-testid="sidebar"
    >
      {/* Logo */}
      <div className="h-14 border-b border-black/10 flex items-center px-5">
        <button
          onClick={() => goTo("/dashboard")}
          className="flex items-center gap-2"
          data-testid="sidebar-logo"
        >
          <div className="w-7 h-7 bg-black rounded-sm flex items-center justify-center">
            <span className="text-white font-black text-xs font-mono">d.</span>
          </div>
          <span className="font-black text-lg tracking-tighter" style={{ fontFamily: "var(--font-heading)" }}>
            do.it
          </span>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto sidebar-scroll px-3 py-4">
        {/* Dashboard */}
        <button
          onClick={() => goTo("/dashboard")}
          className={cn(
            "w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-sm transition-colors",
            isActive("/dashboard")
              ? "bg-black text-white"
              : "text-gray-700 hover:bg-black/5"
          )}
          data-testid="nav-dashboard"
        >
          <LayoutDashboard className="w-4 h-4" />
          Dashboard
        </button>

        {/* Cross Project */}
        <button
          onClick={() => goTo("/cross-project")}
          className={cn(
            "w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-sm transition-colors mt-1",
            isActive("/cross-project")
              ? "bg-black text-white"
              : "text-gray-700 hover:bg-black/5"
          )}
          data-testid="nav-cross-project"
        >
          <Globe className="w-4 h-4" />
          Cross Project
        </button>

        {/* Settings — admin only */}
        {user?.role === "ADMIN" && (
        <button
          onClick={() => goTo("/settings")}
          className={cn(
            "w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-sm transition-colors mt-1",
            isActive("/settings")
              ? "bg-black text-white"
              : "text-gray-700 hover:bg-black/5"
          )}
          data-testid="nav-settings"
        >
          <Settings2 className="w-4 h-4" />
          Settings
        </button>
        )}

        {/* Projects section */}
        <div className="mt-6">
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
              Projects
            </span>
            <button
              onClick={onCreateProject}
              className="p-0.5 hover:bg-black/5 rounded-sm transition-colors"
              data-testid="create-project-sidebar-btn"
            >
              <Plus className="w-3.5 h-3.5 text-gray-400" />
            </button>
          </div>

          {projects.map((project) => (
            <div key={project.project_id}>
              <button
                onClick={() => toggleProject(project.key)}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-1.5 text-sm rounded-sm transition-colors",
                  "text-gray-700 hover:bg-black/5"
                )}
                data-testid={`project-nav-${project.key}`}
              >
                {expandedProjects.has(project.key) ? (
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                )}
                <FolderOpen className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" />
                <span className="truncate font-medium">{project.name}</span>
                <span className="ml-auto text-[10px] font-mono text-gray-400">
                  {project.key}
                </span>
              </button>

              {expandedProjects.has(project.key) && (
                <div className="ml-5 pl-3 border-l border-black/8">
                  {Object.entries(BOARD_LABELS).map(([boardKey, label]) => {
                    const Icon = BOARD_ICONS[boardKey];
                    return (
                      <button
                        key={boardKey}
                        onClick={() => goTo(`/project/${project.key}/${boardKey}`)}
                        className={cn(
                          "w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-sm transition-colors",
                          isBoardActive(project.key, boardKey)
                            ? "bg-black/8 text-black font-semibold"
                            : "text-gray-500 hover:bg-black/5 hover:text-gray-700"
                        )}
                        data-testid={`board-nav-${project.key}-${boardKey}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </nav>

      {/* User section */}
      {user && (
        <div className="border-t border-black/10 p-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center text-xs font-bold text-gray-600">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-[10px] text-gray-400 truncate">{user.email}</p>
            </div>
            <button
              onClick={logout}
              className="p-1.5 hover:bg-black/5 rounded-sm transition-colors"
              data-testid="logout-btn"
            >
              <LogOut className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
