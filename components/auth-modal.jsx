"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, LogOut, X } from "lucide-react";
import { NavText } from "@/components/language-switcher";

const AuthModalContext = createContext(null);
export const roleDashboardPath = (role) =>
  role === "admin"
    ? "/dashboard/admin"
    : role === "officer"
      ? "/dashboard/officer"
      : role === "faa"
        ? "/dashboard/faa"
        : "/dashboard/citizen";

export function AuthModalProvider({ children }) {
  const [mode, setMode] = useState(null);
  const [user, setUser] = useState(undefined);
  const router = useRouter();
  const pathname = usePathname();

  const refreshUser = useCallback(async () => {
    try {
      const r = await fetch("/api/auth/me", { cache: "no-store" });
      if (!r.ok) {
        setUser(null);
        return;
      }
      const d = await r.json();
      setUser(d.user || null);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [pathname, refreshUser]);

  useEffect(() => {
    const onAuthChanged = () => { void refreshUser(); };
    window.addEventListener("rti-auth-changed", onAuthChanged);
    return () => window.removeEventListener("rti-auth-changed", onAuthChanged);
  }, [refreshUser]);

  useEffect(() => {
    if (user) setMode(null);
  }, [user]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("auth");
    if (!user && (requested === "login" || requested === "register")) setMode(requested);
  }, []);

  useEffect(() => {
    if (!mode) return;
    const onKeyDown = (event) => { if (event.key === "Escape") setMode(null); };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [mode]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || (mode === "login" ? "Unable to sign in" : "Unable to create account")); return; }
      setMode(null);
      setUser(data.user || null);
      window.dispatchEvent(new Event("rti-auth-changed"));
      router.replace(mode === "login" ? roleDashboardPath(data.user.role) : "/dashboard/citizen");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const open = (nextMode) => { setError(""); setMode(nextMode); };
  const signOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      window.dispatchEvent(new Event("rti-auth-changed"));
      router.replace("/");
      router.refresh();
    }
  };

  return (
    <AuthModalContext.Provider value={{ open, user, signOut, refreshUser }}>
      {children}
      {mode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setMode(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="auth-title" className="relative my-auto w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <button type="button" onClick={() => setMode(null)} aria-label="Close" className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
            <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">RTI ONE · SECURE PORTAL</span>
            <h2 id="auth-title" className="mt-4 text-2xl font-bold text-navy">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{mode === "login" ? "Sign in to your citizen, officer, or administrator workspace." : "A secure account to submit and follow RTI applications."}</p>
            <form className="mt-6 space-y-4" onSubmit={submit}>
              {mode === "register" && <label className="label">Full name<input className="field" name="name" required minLength={2} placeholder="Your name" /></label>}
              <label className="label">Email<input className="field" name="email" type="email" required placeholder="you@example.com" /></label>
              {mode === "register" && <label className="label">Mobile number<input className="field" name="mobile" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} required placeholder="10-digit mobile number" /></label>}
              <label className="label">Password<input className="field" name="password" type="password" minLength={mode === "register" ? 10 : undefined} required placeholder={mode === "register" ? "At least 10 characters" : "Your password"} /></label>
              {mode === "register" && <p className="-mt-2 text-xs text-slate-500">Use at least 10 characters.</p>}
              {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
              <button className="btn-primary w-full" disabled={loading}>{loading ? (mode === "login" ? "Signing in…" : "Creating…") : (mode === "login" ? "Sign in securely" : "Create secure account")}</button>
            </form>
            <p className="mt-5 text-center text-sm text-slate-600">
              {mode === "login" ? "New here?" : "Already registered?"}{" "}
              <button type="button" onClick={() => open(mode === "login" ? "register" : "login")} className="font-bold text-emerald-700 hover:text-emerald-900">{mode === "login" ? "Create an account" : "Sign in"}</button>
            </p>
          </section>
        </div>
      )}
    </AuthModalContext.Provider>
  );
}

export function useAuthSession() {
  return useContext(AuthModalContext);
}

export function AuthModalTrigger({ mode, children, className = "", ...props }) {
  const ctx = useContext(AuthModalContext);
  return <button type="button" className={className} onClick={() => ctx?.open?.(mode)} {...props}>{children}</button>;
}

export function HeaderAuthNav() {
  const ctx = useContext(AuthModalContext);
  const user = ctx?.user;

  if (user) {
    return (
      <>
        <a
          href={roleDashboardPath(user.role)}
          className="btn-primary !rounded-lg !px-3 !py-2 sm:!px-4"
        >
          <LayoutDashboard size={15} />
          <NavText k="dashboardNav" />
        </a>
        <button
          type="button"
          onClick={() => ctx?.signOut?.()}
          className="inline-flex items-center gap-1.5 text-slate-700 transition hover:text-emerald-700"
        >
          <LogOut size={15} />
          <NavText k="signOut" />
        </button>
      </>
    );
  }

  return (
    <>
      <AuthModalTrigger mode="login" className="text-slate-700 transition hover:text-emerald-700">
        <NavText k="navSignIn" />
      </AuthModalTrigger>
      <AuthModalTrigger mode="register" className="btn-primary !rounded-lg !px-3 !py-2 sm:!px-4">
        <NavText k="navGetStarted" /> <ArrowUpRight size={15} />
      </AuthModalTrigger>
    </>
  );
}
