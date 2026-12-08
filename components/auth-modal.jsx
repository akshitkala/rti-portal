"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, LogOut } from "lucide-react";
import { NavText, useLang } from "@/components/language-switcher";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const AuthModalContext = createContext(null);
export const roleDashboardPath = (role) =>
  role === "admin"
    ? "/dashboard/admin"
    : role === "officer"
      ? "/dashboard/officer"
      : role === "faa"
        ? "/dashboard/faa"
        : "/dashboard/citizen";

const SAMPLE_ACCOUNTS = [
  { role: "Citizen", name: "Meera Sharma", email: "meera.sharma@civic.in" },
  { role: "Officer (PIO)", name: "R. K. Verma", email: "rk.verma@pwd.gov.sim" },
  { role: "Appellate Bench", name: "Justice K. Rao", email: "k.rao@faa.gov.sim" },
  { role: "Admin", name: "Portal Ops", email: "admin@rtione.sim" },
];

function AuthFormCard({ mode, onSwitchMode, onSubmit, error, loading, lang, setLang, inModal = false }) {
  const [showPw, setShowPw] = useState(false);
  const [email, setEmail] = useState("");
  const isHi = lang === "hi";
  const isLogin = mode === "login";

  const Wrapper = inModal ? "div" : "section";
  const wrapperClass = inModal
    ? "flex flex-col gap-gutter-md"
    : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg";

  return (
    <Wrapper aria-labelledby="auth-card-title" className={wrapperClass}>
      <div className={`flex flex-col gap-gutter-xs ${inModal ? "pr-10" : ""}`}>
        <span className="inline-flex items-center gap-1 self-start px-gutter-sm py-0.5 bg-acid-lime text-on-acid-lime font-label text-label-sm rounded-sm">
          <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">
            {isLogin ? "science" : "person_add"}
          </span>
          <span>
            {isLogin
              ? isHi ? "अभ्यास पोर्टल" : "Practice portal"
              : isHi ? "नागरिक अभ्यास खाता" : "Citizen practice account"}
          </span>
        </span>
        <h1
          id="auth-card-title"
          className={`font-display text-light-on-surface dark:text-dark-on-surface text-balance ${
            inModal ? "text-headline-lg-mobile sm:text-headline-lg" : "text-display-md-mobile md:text-display-md"
          }`}
        >
          {isLogin
            ? isHi ? "RTI One में साइन इन करें" : "Sign in to RTI One"
            : isHi ? "अपना अभ्यास खाता बनाएँ" : "Create your account"}
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
          {isLogin
            ? isHi
              ? "अपने 30-दिन के आवेदन, अधिकारी के जवाब और अपील देखें।"
              : "Pick up your active 30-day requests, officer replies, or appeal hearings."
            : isHi
              ? "RTI आवेदन लिखने, 30-दिन की समय-सीमा देखने और प्रथम अपील का अभ्यास करें।"
              : "Draft practice RTI requests, follow the 30-day clock, and test First Appeals safely."}
        </p>
      </div>

      <form className="flex flex-col gap-gutter-md" onSubmit={onSubmit}>
        {!isLogin && (
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "पूरा नाम" : "Full name"}
            </span>
            <input
              name="name"
              type="text"
              required
              minLength={2}
              placeholder="Aarav Deshmukh"
              className="min-h-[44px] w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md placeholder:text-light-on-surface-variant focus:border-electric-cobalt focus:ring-0 focus:outline-none"
            />
          </label>
        )}

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            {isHi ? "ईमेल पता" : "Email address"}
          </span>
          <input
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isLogin ? "meera.sharma@civic.in" : "aarav.deshmukh@civic.in"}
            className="min-h-[44px] w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md placeholder:text-light-on-surface-variant focus:border-electric-cobalt focus:ring-0 focus:outline-none"
          />
        </label>

        {!isLogin && (
          <>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                {isHi ? "मोबाइल नंबर (10 अंक)" : "Mobile number (10 digits)"}
              </span>
              <input
                name="mobile"
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                required
                placeholder="9876543210"
                className="min-h-[44px] w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md placeholder:text-light-on-surface-variant focus:border-electric-cobalt focus:ring-0 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "पसंदीदा भाषा" : "Preferred language"}
                </span>
                <select
                  value={lang}
                  onChange={(e) => setLang?.(e.target.value)}
                  className="min-h-[44px] w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "राज्य / केंद्र शासित प्रदेश" : "State / UT"}
                </span>
                <select
                  defaultValue="Maharashtra"
                  className="min-h-[44px] w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                >
                  <option>Maharashtra</option>
                  <option>Delhi NCT</option>
                  <option>Karnataka</option>
                  <option>Rajasthan</option>
                  <option>Uttar Pradesh</option>
                </select>
              </label>
            </div>
          </>
        )}

        <label className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {isLogin ? (isHi ? "पासवर्ड" : "Password") : (isHi ? "पासवर्ड बनाएँ" : "Create password")}
            </span>
          </div>
          <div className="relative flex items-center">
            <input
              name="password"
              type={showPw ? "text" : "password"}
              minLength={isLogin ? undefined : 10}
              required
              placeholder={isLogin ? "••••••••••" : isHi ? "कम से कम 10 अक्षर" : "Minimum 10 characters"}
              className="min-h-[44px] w-full pl-gutter-md pr-12 py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md placeholder:text-light-on-surface-variant focus:border-electric-cobalt focus:ring-0 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? "Hide password" : "Show password"}
              className="absolute right-1 inline-flex items-center justify-center w-10 h-10 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
            >
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                {showPw ? "visibility_off" : "visibility"}
              </span>
            </button>
          </div>
        </label>

        {error && (
          <p role="alert" className="p-gutter-sm bg-coral border border-light-outline-variant rounded-sm font-label text-label-md text-on-coral">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] w-full px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-outline dark:focus-visible:ring-dark-outline focus-visible:ring-offset-2 transition-colors duration-state-change"
        >
          <span>
            {loading
              ? isLogin
                ? isHi ? "साइन इन हो रहा है..." : "Signing in..."
                : isHi ? "खाता बन रहा है..." : "Creating account..."
              : isLogin
                ? isHi ? "साइन इन करें" : "Sign in"
                : isHi ? "अभ्यास खाता बनाएँ" : "Create practice account"}
          </span>
          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span>
        </button>
      </form>

      {isLogin ? (
        <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md flex flex-col gap-gutter-sm">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isHi ? "नमूना अभ्यास खाता ईमेल चुनें" : "Quick fill a sample practice account"}
          </p>
          <div className="grid grid-cols-2 gap-gutter-xs">
            {SAMPLE_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                onClick={() => setEmail(acct.email)}
                className="min-h-[44px] px-gutter-sm py-gutter-xs bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm text-left hover:border-light-outline dark:hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
              >
                <span className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {acct.role}
                </span>
                <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {acct.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
          {isHi
            ? "कोई आधार या सरकारी आईडी आवश्यक नहीं है। RTI One एक अभ्यास पोर्टल है।"
            : "No Aadhaar or government ID required. RTI One is a simulated civic learning portal."}
        </p>
      )}

      <p className="text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {isLogin ? (isHi ? "RTI One पर नए हैं? " : "New to RTI One? ") : (isHi ? "पहले से खाता है? " : "Already have an account? ")}
        <button
          type="button"
          onClick={onSwitchMode}
          className="font-label text-label-lg text-electric-cobalt dark:text-dark-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm"
        >
          {isLogin ? (isHi ? "अभ्यास खाता बनाएँ" : "Create a practice account") : (isHi ? "साइन इन करें" : "Sign in")}
        </button>
      </p>
    </Wrapper>
  );
}

export function AuthModalProvider({ children }) {
  const { lang, setLang } = useLang();
  const [mode, setMode] = useState(null);
  const [returnTo, setReturnTo] = useState("");
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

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
  }, [refreshUser]);

  useEffect(() => {
    const onAuthChanged = () => {
      void refreshUser();
    };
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

  const submitAuth = async (targetMode, event, targetReturnTo = returnTo) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const endpoint = targetMode === "login" ? "/api/auth/login" : "/api/auth/register";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || (targetMode === "login" ? "Unable to sign in" : "Unable to create account"));
        return;
      }
      setMode(null);
      setUser(data.user || null);
      window.dispatchEvent(new Event("rti-auth-changed"));
      const fallback = targetMode === "login" ? roleDashboardPath(data.user.role) : "/dashboard/citizen";
      const safeReturnTo = targetReturnTo.startsWith("/") && !targetReturnTo.startsWith("//");
      const destination = safeReturnTo && (data.user.role === "citizen" || targetMode === "register") ? targetReturnTo : fallback;
      router.replace(destination);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const open = (nextMode, destination = "") => {
    setError("");
    setReturnTo(destination);
    setMode(nextMode);
  };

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
    <AuthModalContext.Provider value={{ open, user, signOut, refreshUser, submitAuth, error, setError, loading, lang, setLang }}>
      {children}
      <Dialog open={Boolean(mode)} onOpenChange={(isOpen) => { if (!isOpen) setMode(null); }}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md max-h-[92vh] overflow-y-auto p-6 sm:p-8 bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm shadow-2xl gap-0">
          <DialogTitle className="sr-only">
            {mode === "login" ? "Sign in to RTI One" : "Create your account"}
          </DialogTitle>
          {mode && (
            <AuthFormCard
              inModal
              mode={mode}
              onSwitchMode={() => open(mode === "login" ? "register" : "login", returnTo)}
              onSubmit={(e) => submitAuth(mode, e)}
              error={error}
              loading={loading}
              lang={lang}
              setLang={setLang}
            />
          )}
        </DialogContent>
      </Dialog>
    </AuthModalContext.Provider>
  );
}

export function AuthStandalonePage({ mode }) {
  const ctx = useAuthSession();
  const router = useRouter();
  const [isDark, setIsDark] = useState(false);
  const isLogin = mode === "login";
  const lang = ctx?.lang || "en";

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark") || document.documentElement.dataset.theme === "dark");
  }, []);

  useEffect(() => {
    if (ctx?.user) {
      router.replace(roleDashboardPath(ctx.user.role));
    }
  }, [ctx?.user, router]);

  const toggleTheme = () => {
    const next = isDark ? "light" : "dark";
    setIsDark(!isDark);
    document.documentElement.dataset.theme = next;
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.style.colorScheme = next;
    try { window.localStorage.setItem("rti_theme", next); } catch {}
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body">
      <header className="w-full max-w-[1140px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
        <Link href="/" className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
          <span className="inline-flex items-center justify-center w-9 h-9 bg-electric-cobalt text-on-electric-cobalt font-display text-headline-sm rounded-sm">R</span>
          <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">RTI One</span>
        </Link>

        <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm">
          <button
            type="button"
            onClick={() => ctx?.setLang?.(lang === "en" ? "hi" : "en")}
            className="inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-outline dark:hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
            aria-label="Switch language between English and Hindi"
          >
            <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">translate</span>
            <span>{lang === "hi" ? "हिन्दी / EN" : "EN / हिन्दी"}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex items-center justify-center w-11 h-11 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm text-light-on-surface dark:text-dark-on-surface hover:border-light-outline dark:hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">{isDark ? "light_mode" : "dark_mode"}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-gutter-md py-gutter-xl">
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          <AuthFormCard
            mode={mode}
            onSwitchMode={() => {
              ctx?.setError?.("");
              router.push(isLogin ? "/register" : "/login");
            }}
            onSubmit={(e) => ctx?.submitAuth?.(mode, e, "")}
            error={ctx?.error || ""}
            loading={Boolean(ctx?.loading)}
            lang={lang}
            setLang={ctx?.setLang}
          />
        </div>
      </main>

      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="max-w-[1140px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {lang === "hi"
              ? "अभ्यास कार्यक्षेत्र — केवल नमूना भारतीय नागरिक रिकॉर्ड।"
              : "Simulated practice workspace — sample Indian civic records only."}
          </p>
          <Link
            href={isLogin ? "/track" : "/#faq"}
            className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:underline min-h-[44px] inline-flex items-center"
          >
            {isLogin ? (lang === "hi" ? "बिना साइन इन के ट्रैक करें" : "Track without signing in") : "FAQ"}
          </Link>
        </div>
      </footer>
    </div>
  );
}

export function useAuthSession() {
  return useContext(AuthModalContext);
}

export function AuthModalTrigger({ mode, children, className = "", returnTo = "", onClick, ...props }) {
  const ctx = useContext(AuthModalContext);
  return (
    <button
      type="button"
      className={className}
      {...props}
      onClick={(e) => {
        onClick?.(e);
        ctx?.open?.(mode, returnTo);
      }}
    >
      {children}
    </button>
  );
}

export function HeaderAuthNav() {
  const ctx = useContext(AuthModalContext);
  const user = ctx?.user;

  if (user) {
    return (
      <>
        <a href={roleDashboardPath(user.role)} className="btn-primary !rounded-lg !px-3 !py-2 sm:!px-4">
          <LayoutDashboard size={15} />
          <NavText k="dashboardNav" />
        </a>
        <button type="button" onClick={() => ctx?.signOut?.()} className="rti-btn-secondary !min-h-[44px] !px-3 !py-2 text-xs sm:text-sm">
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
