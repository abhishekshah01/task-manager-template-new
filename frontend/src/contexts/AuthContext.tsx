// JWT auth context. Exports a shared `api` axios instance that auto-attaches the Bearer token
// via interceptor. All API calls across the app should use this `api` instance.
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import axios from "axios";

// Shared axios instance — relative URLs routed by Vite proxy (dev) or K8s ingress (preview).
// REACT_APP_BACKEND_URL exists in .env for system constraint but is NOT used as baseURL
// because it may differ from the user's browsing origin, causing cross-origin auth failures.
const api = axios.create({
  baseURL: "",
});

// Module-level interceptor — registered once at import time, never ejected by React lifecycle.
// Reads from localStorage on every request to guarantee the latest token is always attached.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export { api };

export interface User {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
  auth_type: string;
  role: string;
  roles?: string[];
}

export interface UserResponse {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
  auth_type: string;
  role: string;
  roles?: string[];
}

interface AuthContextValue {
  user: UserResponse | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  googleAuth: () => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  setToken: (token: string | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const tokenRef = useRef<string | null>(localStorage.getItem("access_token"));

  // Persist token to both ref (for in-memory access) and localStorage (for interceptor + reload).
  const setToken = useCallback((token: string | null) => {
    tokenRef.current = token;
    if (token) {
      localStorage.setItem("access_token", token);
    } else {
      localStorage.removeItem("access_token");
    }
  }, []);

  const checkAuth = useCallback(async () => {
    const storedToken = tokenRef.current || localStorage.getItem("access_token");
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    tokenRef.current = storedToken;
    try {
      const response = await api.get<UserResponse>("/api/auth/me");
      setUser(response.data);
    } catch {
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, [setToken]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await api.post("/api/auth/login", {
        email,
        password,
      });
      const { access_token, user: userData } = response.data;
      setToken(access_token);
      setUser(userData);
    },
    [setToken]
  );

  const signup = useCallback(
    async (name: string, email: string, password: string) => {
      const response = await api.post("/api/auth/signup", {
        name,
        email,
        password,
      });
      const { access_token, user: userData } = response.data;
      setToken(access_token);
      setUser(userData);
    },
    [setToken]
  );

  // Redirect to Google OAuth provider; callback handled by AuthCallback page.
  const googleAuth = useCallback(() => {
    const authUrl = "https://auth.emergentagent.com";
    const redirectUri = `${window.location.origin}/auth/callback`;
    window.location.href = `${authUrl}/oauth/google?redirect_uri=${encodeURIComponent(redirectUri)}`;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/api/auth/logout");
    } finally {
      setToken(null);
      setUser(null);
    }
  }, [setToken]);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, signup, googleAuth, logout, checkAuth, setToken }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
