"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, LogOut } from "lucide-react";
import { NavText, useLang } from "@/components/language-switcher";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
  const { t } = useLang();
  const [mode, setMode] = useState(null);
  const [returnTo, setReturnTo] = useState("");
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
    if (user === null && (requested === "login" || requested === "register")) setMode(requested);
  }, [user]);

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
      const fallback = mode === "login" ? roleDashboardPath(data.user.role) : "/dashboard/citizen";
      const safeReturnTo = returnTo.startsWith("/") && !returnTo.startsWith("//");
      const destination = safeReturnTo && (data.user.role === "citizen" || mode === "register") ? returnTo : fallback;
      router.replace(destination);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const open = (nextMode, destination = "") => { setError(""); setReturnTo(destination); setMode(nextMode); };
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
      <Dialog open={Boolean(mode)} onOpenChange={(open) => { if (!open) setMode(null); }}>
        <DialogContent>
          <DialogHeader><span className="text-xs font-bold tracking-[.16em] text-primary">{t("authSecure")}</span><DialogTitle>{mode === "login" ? t("authWelcome") : t("authCreateTitle")}</DialogTitle><DialogDescription>{mode === "login" ? t("authWelcomeSub") : t("authCreateSub")}</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={submit}>
            {mode === "register" && <label className="label">{t("authName")}<Input name="name" required minLength={2} placeholder={t("authNamePlaceholder")} /></label>}
            <label className="label">{t("authEmail")}<Input name="email" type="email" required placeholder={t("authEmailPlaceholder")} /></label>
            {mode === "register" && <label className="label">{t("authMobile")}<Input name="mobile" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} required placeholder={t("authMobilePlaceholder")} /></label>}
            <label className="label">{t("authPassword")}<Input name="password" type="password" minLength={mode === "register" ? 10 : undefined} required placeholder={t("authPasswordPlaceholder")} /></label>
            {mode === "register" && <p className="-mt-2 text-xs text-muted-foreground">{t("authPasswordHint")}</p>}
            {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
            <Button className="w-full" disabled={loading}>{loading ? (mode === "login" ? t("authSigningIn") : t("authCreating")) : (mode === "login" ? t("authSignInAction") : t("authCreateAction"))}</Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">{mode === "login" ? t("authNewHere") : t("authAlreadyRegistered")} {" "}<button type="button" onClick={() => open(mode === "login" ? "register" : "login", returnTo)} className="font-semibold text-primary hover:underline">{mode === "login" ? t("authSwitchToRegister") : t("authSwitchToLogin")}</button></p>
        </DialogContent>
      </Dialog>
    </AuthModalContext.Provider>
  );
}

export function useAuthSession() {
  return useContext(AuthModalContext);
}

export function AuthModalTrigger({ mode, children, className = "", returnTo = "", ...props }) {
  const ctx = useContext(AuthModalContext);
  return <button type="button" className={className} onClick={() => ctx?.open?.(mode, returnTo)} {...props}>{children}</button>;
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
          className="rti-btn-secondary !min-h-[44px] !px-3 !py-2 text-xs sm:text-sm"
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
      <AuthModalTrigger mode="register" returnTo="/dashboard/citizen?view=new" className="btn-primary !rounded-lg !px-3 !py-2 sm:!px-4">
        <NavText k="navGetStarted" /> <ArrowUpRight size={15} />
      </AuthModalTrigger>
    </>
  );
}
