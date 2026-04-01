import React, { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function Login() {
  const { login, signup } = useAuth();
  const { t } = useTranslation();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      toast.error("Please enter a valid email address");
      return;
    }
    setLoading(true);
    try {
      if (isSignUp) {
        await signup(name, email, password);
        toast.success("Account created");
      } else {
        await login(email, password);
        toast.success("Welcome back");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      const msg = axiosErr?.response?.data?.detail || (isSignUp ? "Signup failed" : "Invalid credentials");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" data-testid="login-page">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-black relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center space-y-6">
            <div className="w-20 h-20 mx-auto rounded-sm bg-white flex items-center justify-center">
              <span
                className="text-black font-black text-3xl tracking-tighter"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                d.
              </span>
            </div>
            <h2
              className="text-4xl font-black text-white tracking-tighter"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              do.it
            </h2>
            <p className="text-white/50 text-sm max-w-xs leading-relaxed">
              Ship faster, together. Project management<br />built for teams that build.
            </p>
          </div>
        </div>
        {/* Decorative grid */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }} />
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center bg-white px-6">
        <div className="w-full max-w-sm" data-testid="auth-form">
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-6 lg:hidden">
              <div className="w-8 h-8 bg-black rounded-sm flex items-center justify-center">
                <span className="text-white font-black text-sm" style={{ fontFamily: "var(--font-heading)" }}>d.</span>
              </div>
              <span className="font-black text-xl tracking-tighter" style={{ fontFamily: "var(--font-heading)" }}>do.it</span>
            </div>
            <h1
              className="text-2xl font-black tracking-tighter text-black"
              style={{ fontFamily: "var(--font-heading)" }}
              data-testid="auth-title"
            >
              {isSignUp ? "Create account" : "Sign in"}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {isSignUp ? "Get started with do.it" : "Welcome back to do.it"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                  Full Name
                </label>
                <Input
                  data-testid="name-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  required={isSignUp}
                  className="h-10 rounded-sm border-black/15 focus:border-black focus:ring-1 focus:ring-black"
                />
              </div>
            )}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                Email
              </label>
              <Input
                type="email"
                data-testid="email-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@company.com"
                required
                className="h-10 rounded-sm border-black/15 focus:border-black focus:ring-1 focus:ring-black"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1.5 block">
                Password
              </label>
              <Input
                type="password"
                data-testid="password-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                required
                className="h-10 rounded-sm border-black/15 focus:border-black focus:ring-1 focus:ring-black"
              />
            </div>
            <button
              type="submit"
              data-testid="submit-button"
              disabled={loading}
              className="w-full h-10 bg-black text-white font-medium text-sm rounded-sm hover:bg-black/90 disabled:opacity-50 transition-colors"
            >
              {loading ? "Loading..." : isSignUp ? "Create Account" : "Sign In"}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              data-testid="toggle-auth-mode"
              onClick={() => setIsSignUp(!isSignUp)}
              className="font-semibold text-black hover:underline"
            >
              {isSignUp ? "Sign In" : "Sign Up"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
