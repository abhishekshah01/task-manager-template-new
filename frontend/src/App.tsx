import React, { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ProjectsProvider } from "@/contexts/ProjectsContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { themeConfig } from "@/theme.config";
import { Toaster } from "sonner";

const Login = lazy(() => import("@/pages/Login"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const ProjectBoard = lazy(() => import("@/pages/ProjectBoard"));
const IssuePage = lazy(() => import("@/pages/IssuePage"));
const CrossProjectBoard = lazy(() => import("@/pages/CrossProjectBoard"));
const SettingsPage = lazy(() => import("@/pages/Settings"));

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-black border-t-transparent" />
    </div>
  );
}

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  const isAdmin = user.role === "ADMIN" || user.roles?.includes("ADMIN");
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function App() {
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--primary", themeConfig.colors.primary);
    root.style.setProperty("--primary-foreground", themeConfig.colors.primaryForeground);
    root.style.setProperty("--secondary", themeConfig.colors.secondary);
    root.style.setProperty("--secondary-foreground", themeConfig.colors.secondaryForeground);
    root.style.setProperty("--accent", themeConfig.colors.accent);
    root.style.setProperty("--accent-foreground", themeConfig.colors.accentForeground);
    root.style.setProperty("--radius", themeConfig.borderRadius);
    root.style.setProperty("--font-heading", themeConfig.fonts.heading);
    root.style.setProperty("--font-body", themeConfig.fonts.body);
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ProjectsProvider>
            <Suspense fallback={<LoadingSpinner />}>
              <Routes>
                <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
                <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
                <Route path="/project/:projectKey/:boardType" element={<PrivateRoute><ProjectBoard /></PrivateRoute>} />
                <Route path="/issue/:issueKey" element={<PrivateRoute><IssuePage /></PrivateRoute>} />
                <Route path="/cross-project" element={<PrivateRoute><CrossProjectBoard /></PrivateRoute>} />
                <Route path="/settings" element={<AdminRoute><SettingsPage /></AdminRoute>} />
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </ProjectsProvider>
          <Toaster position="top-right" richColors closeButton />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
