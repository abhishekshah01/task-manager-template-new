# do.it Frontend — AGENTS.md

## Stack
React 19, TypeScript, Vite, Tailwind CSS 3, shadcn/ui, @hello-pangea/dnd, Framer Motion, sonner (toasts), react-router-dom

## Structure
```
src/
├── App.tsx              ← Routes + providers
├── site.config.ts       ← App branding
├── theme.config.ts      ← Color/font config
├── index.css            ← CSS variables + custom styles
├── pages/
│   ├── Login.tsx        ← Auth (email/password)
│   ├── Dashboard.tsx    ← Stats, project list, recent issues
│   ├── ProjectBoard.tsx ← Kanban board with board tabs
│   └── Settings.tsx     ← Slack integration admin panel
├── components/
│   ├── AppLayout.tsx    ← Sidebar + TopBar wrapper
│   ├── Sidebar.tsx      ← Left nav (dashboard, cross-project, settings, projects)
│   ├── TopBar.tsx       ← Search + Create Issue + profile dropdown
│   ├── KanbanBoard.tsx  ← DnD board with 4 columns
│   ├── IssueCard.tsx    ← Card in kanban column
│   ├── IssueSidePanel.tsx ← Right panel with @mention autocomplete + comments
│   ├── CreateIssueModal.tsx ← Create issue/initiative dialog
│   ├── CreateProjectModal.tsx ← Create project dialog
│   └── ErrorBoundary.tsx
├── contexts/
│   ├── AuthContext.tsx   ← Auth state, API client (axios)
│   └── ProjectsContext.tsx ← Project list state
├── components/ui/       ← shadcn/ui components + custom Switch
└── i18n/                ← i18next translations
```

## Design System
- **Theme**: Swiss/high-contrast (black primary, white background)
- **Fonts**: Chivo (headings), IBM Plex Sans (body), JetBrains Mono (mono/keys)
- **Border Radius**: 0.125rem (sharp edges)
- **Issue Type Colors**: Indigo (Initiative), Orange (Design), Blue (Frontend), Slate (Backend), Yellow (QA), Red (Bug)
- **Status Colors**: Gray (Backlog), Blue (In Progress), Amber (Review), Green (Done)

## Routes
- `/login` → Login page
- `/dashboard` → Dashboard (PrivateRoute)
- `/project/:projectKey/:boardType` → ProjectBoard (PrivateRoute)
- `/issue/:issueKey` → IssuePage — dedicated detail view (PrivateRoute)
- `/cross-project` → CrossProjectBoard (PrivateRoute)
- `/settings` → Settings — Slack integration admin panel (AdminRoute — ADMIN role required)

## Key Patterns
- Lazy-loaded pages with Suspense
- API calls via axios instance from AuthContext — Bearer token injected by **module-level interceptor** (reads from `localStorage` on every request; immune to React StrictMode lifecycle)
- Axios `baseURL` is hardcoded to `""` (empty string) — all API calls use relative URLs routed by Vite proxy (dev) or K8s ingress (preview). **Never** set `REACT_APP_BACKEND_URL` or `VITE_BACKEND_URL` in a frontend `.env` file — this will break auth by pointing to a stale deployment URL
- Drag-and-drop via @hello-pangea/dnd with optimistic UI updates
- Board silently refreshes after drag (`fetchIssues(true)`) — no loading spinner flash
- Board auto-refreshes when CreateIssueModal closes (via `prevModalOpen` ref)
- TopBar "Create Issue" modal inherits current board context (project + issue type) from URL params
- Issue side panel opens via Sheet component (shadcn/ui)
- URL query param `?issue=ID` for deep-linking to issue panel
- data-testid on all interactive elements
- @mention autocomplete: type `@` in comment input → dropdown with user list filtered by search
- @mention format stored: `@[Full Name](user_id)` → rendered as blue pill tags
- Custom Switch component in /components/ui/switch.tsx (shadcn switch not available)
- Error toasts (sonner) on failed data fetches in Dashboard, ProjectBoard, CrossProjectBoard
- CreateIssueModal resets all fields (including child task checkboxes) when modal closes
- Settings link in sidebar hidden for non-ADMIN users
- **AdminRoute** checks both `user.role === "ADMIN"` and `user.roles?.includes("ADMIN")`
- Shared constants in `src/constants/issueStyles.ts` — `TYPE_STYLES` and `BOARD_MAP` imported by IssueCard, IssueSidePanel, IssuePage, Dashboard, TopBar (no duplication)
- Vite HMR disabled (`hmr: false` in vite.config.ts) + WebSocket stub in index.html to prevent page reloads in preview/proxy environments
