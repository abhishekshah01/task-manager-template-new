import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/contexts/AuthContext";
import { Search, Plus, Menu, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { TYPE_STYLES, BOARD_MAP } from "@/constants/issueStyles";

interface TopBarProps {
  onMenuClick: () => void;
  onCreateIssue: () => void;
}

export function TopBar({ onMenuClick, onCreateIssue }: TopBarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfile(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }
    const timeout = setTimeout(() => {
      api
        .get(`/api/search?q=${encodeURIComponent(searchQuery)}`)
        .then((r) => {
          setSearchResults(r.data);
          setShowResults(true);
        })
        .catch(() => setSearchResults([]));
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  return (
    <div
      className="h-14 border-b border-black/10 bg-white flex items-center justify-between px-4 md:px-6 flex-shrink-0"
      data-testid="topbar"
    >
      <div className="flex items-center gap-3">
        {/* Mobile menu */}
        <button
          onClick={onMenuClick}
          className="md:hidden p-1.5 hover:bg-black/5 rounded-sm"
          data-testid="mobile-menu-btn"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Search */}
        <div ref={searchRef} className="relative">
          <div className="flex items-center gap-2 bg-gray-50 border border-black/10 rounded-sm px-3 py-1.5 w-64 md:w-80 focus-within:border-black/30 transition-colors">
            <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search issues..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchResults.length > 0 && setShowResults(true)}
              className="bg-transparent text-sm w-full outline-none placeholder:text-gray-400"
              data-testid="global-search-input"
            />
          </div>
          {showResults && searchResults.length > 0 && (
            <div className="absolute top-full left-0 mt-1 w-full bg-white border border-black/15 rounded-sm shadow-lg z-50 max-h-72 overflow-y-auto">
              {searchResults.map((item: any) => (
                <button
                  key={item.issue_id}
                  onClick={() => {
                    setShowResults(false);
                    setSearchQuery("");
                    const projectKey = item.issue_key.split("-")[0];
                    const board = BOARD_MAP[item.issue_type] || "initiatives";
                    navigate(`/project/${projectKey}/${board}?issue=${item.issue_id}`);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-black/5 flex items-center gap-2.5 border-b border-black/5 last:border-b-0"
                  data-testid={`search-result-${item.issue_key}`}
                >
                  <span className="text-[11px] font-mono font-bold text-gray-500 flex-shrink-0">
                    {item.issue_key}
                  </span>
                  <span className="text-sm truncate">{item.title}</span>
                  <span
                    className={cn(
                      "ml-auto text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border flex-shrink-0",
                      TYPE_STYLES[item.issue_type] || "bg-gray-100 text-gray-600 border-gray-200"
                    )}
                  >
                    {item.issue_type}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Create Issue button */}
        <button
          onClick={onCreateIssue}
          className="flex items-center gap-1.5 bg-black text-white px-3 py-1.5 text-sm font-medium rounded-sm hover:bg-black/90 transition-colors"
          data-testid="create-issue-button"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Create Issue</span>
        </button>

        {/* Profile dropdown */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setShowProfile(!showProfile)}
            className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center text-xs font-bold text-gray-600 hover:bg-black/15 transition-colors"
            data-testid="profile-dropdown-btn"
          >
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </button>
          {showProfile && (
            <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-black/15 rounded-sm shadow-lg z-50">
              <div className="px-3 py-2 border-b border-black/10">
                <p className="text-sm font-medium">{user?.name}</p>
                <p className="text-xs text-gray-400">{user?.email}</p>
              </div>
              <button
                onClick={() => { setShowProfile(false); logout(); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-black/5 transition-colors"
                data-testid="profile-logout-btn"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
