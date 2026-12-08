"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { useLang } from "@/components/language-switcher";
import { AuthModalTrigger, useAuthSession, roleDashboardPath } from "@/components/auth-modal";

export default function LandingPage() {
  const { lang, setLang } = useLang();
  const { user, signOut } = useAuthSession();
  const [isDark, setIsDark] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setIsDark(
      document.documentElement.classList.contains("dark") ||
        document.documentElement.dataset.theme === "dark"
    );
  }, []);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const toggleTheme = () => {
    const next = isDark ? "light" : "dark";
    setIsDark(!isDark);
    document.documentElement.dataset.theme = next;
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.style.colorScheme = next;
    try {
      window.localStorage.setItem("rti_theme", next);
    } catch {}
  };

  const startHref = "/dashboard/citizen?view=new";

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body">
      {/* Mobile Nav Drawer (Mobile Landing) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-dark-surface/60 z-40 md:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        id="landing-mobile-drawer"
        aria-label="Mobile navigation"
        aria-hidden={!drawerOpen}
        className={`fixed inset-y-0 left-0 w-[280px] max-w-[85vw] bg-light-surface-container-low dark:bg-dark-surface-container-low border-r-2 border-light-outline dark:border-dark-outline z-50 flex flex-col justify-between p-gutter-lg transition-transform duration-surface-enter md:hidden ${
          drawerOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
        }`}
      >
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-9 h-9 bg-electric-cobalt text-on-electric-cobalt font-display text-headline-sm rounded-sm">
                R
              </span>
              <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                RTI One
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="inline-flex items-center justify-center w-11 h-11 rounded-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
          </div>
          <nav className="flex flex-col gap-gutter-xs" aria-label="Site links">
            <a
              href="#top"
              onClick={() => setDrawerOpen(false)}
              aria-current="page"
              className="flex items-center gap-gutter-sm min-h-[44px] px-gutter-md rounded-sm bg-cobalt-tint dark:bg-dark-surface-container-high text-on-cobalt-tint dark:text-dark-on-surface border-l-4 border-electric-cobalt font-label text-label-lg"
            >
              {lang === "hi" ? "होम" : "Home"}
            </a>
            <a
              href="#how-it-works"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-gutter-sm min-h-[44px] px-gutter-md rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-lg"
            >
              {lang === "hi" ? "यह कैसे काम करता है" : "How it works"}
            </a>
            <Link
              href="/track"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-gutter-sm min-h-[44px] px-gutter-md rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-lg"
            >
              {lang === "hi" ? "आवेदन ट्रैक करें" : "Track a request"}
            </Link>
            <a
              href="#faq"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-gutter-sm min-h-[44px] px-gutter-md rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-lg"
            >
              {lang === "hi" ? "सामान्य प्रश्न" : "FAQ"}
            </a>
          </nav>
        </div>
        <div className="flex flex-col gap-gutter-sm pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
          {user ? (
            <>
              <Link
                href={roleDashboardPath(user.role)}
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center justify-center min-h-[44px] border-2 border-light-outline dark:border-dark-outline rounded-sm font-label text-label-lg"
              >
                {lang === "hi" ? "कार्यक्षेत्र" : "Workspace"}
              </Link>
              <Link
                href={startHref}
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center justify-center min-h-[44px] bg-electric-cobalt text-on-electric-cobalt rounded-sm font-label text-label-lg"
              >
                {lang === "hi" ? "आवेदन दर्ज करें" : "File a request"}
              </Link>
            </>
          ) : (
            <>
              <AuthModalTrigger
                mode="login"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center justify-center min-h-[44px] border-2 border-light-outline dark:border-dark-outline rounded-sm font-label text-label-lg"
              >
                {lang === "hi" ? "साइन इन" : "Sign in"}
              </AuthModalTrigger>
              <AuthModalTrigger
                mode="register"
                returnTo={startHref}
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center justify-center min-h-[44px] bg-electric-cobalt text-on-electric-cobalt rounded-sm font-label text-label-lg"
              >
                {lang === "hi" ? "आवेदन दर्ज करें" : "File a request"}
              </AuthModalTrigger>
            </>
          )}
        </div>
      </aside>

      {/* Dark Editorial Hero Band */}
      <div className="relative overflow-hidden bg-dark-surface text-dark-on-surface pb-36 md:pb-44">
        <img
          src="/images/stitch/landing-1.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-30 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-dark-surface/70 via-dark-surface/80 to-dark-surface pointer-events-none"
        />

        {/* Top Site Header */}
        <header className="relative z-10 max-w-[1180px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="landing-mobile-drawer"
              className="md:hidden inline-flex items-center justify-center w-11 h-11 border border-dark-outline-variant rounded-sm text-dark-on-surface hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary"
            >
              <span className="material-symbols-outlined" aria-hidden="true">menu</span>
            </button>
            <Link
              href="#top"
              className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 bg-electric-cobalt text-on-electric-cobalt font-display text-headline-sm rounded-sm">
                R
              </span>
              <span className="font-headline text-headline-sm text-dark-on-surface">
                RTI One
              </span>
            </Link>
          </div>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-lg">
            <a
              href="#how-it-works"
              className="font-label text-label-md text-dark-on-surface-variant hover:text-dark-on-surface min-h-[44px] inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm"
            >
              How it works
            </a>
            <a
              href="#faq"
              className="font-label text-label-md text-dark-on-surface-variant hover:text-dark-on-surface min-h-[44px] inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm"
            >
              FAQ
            </a>
            <Link
              href="/track"
              className="font-label text-label-md text-dark-on-surface-variant hover:text-dark-on-surface min-h-[44px] inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm"
            >
              Track a request
            </Link>
          </nav>

          <div className="flex flex-wrap items-center gap-gutter-xs sm:gap-gutter-sm">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-sm border border-dark-outline-variant rounded-sm font-label text-label-md text-dark-on-surface hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary"
              aria-label="Switch language between English and Hindi"
            >
              <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                translate
              </span>
              <span>{lang === "hi" ? "हिन्दी / EN" : "EN / हिन्दी"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center w-11 h-11 border border-dark-outline-variant rounded-sm text-dark-on-surface hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary"
            >
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                {isDark ? "light_mode" : "dark_mode"}
              </span>
            </button>

            {user ? (
              <>
                <Link href={roleDashboardPath(user.role)} className="inline-flex items-center justify-center min-h-[44px] px-gutter-md font-label text-label-md text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm">Workspace</Link>
                <button type="button" onClick={() => signOut?.()} className="inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-md font-label text-label-md text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm">
                  <LogOut size={16} aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <AuthModalTrigger mode="login" className="inline-flex items-center justify-center min-h-[44px] px-gutter-md font-label text-label-md text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm">Sign in</AuthModalTrigger>
            )}

            {user ? (
              <Link href={startHref} className="inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-outline transition-colors duration-state-change"><span>File a request</span></Link>
            ) : (
              <AuthModalTrigger mode="register" returnTo={startHref} className="inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-outline transition-colors duration-state-change"><span>File a request</span></AuthModalTrigger>
            )}
          </div>
        </header>

        {/* Centered Hero Section */}
        <section
          id="top"
          className="relative z-10 max-w-4xl mx-auto px-gutter-md pt-gutter-xl pb-gutter-lg text-center flex flex-col items-center gap-gutter-lg"
        >
          <span className="inline-flex items-center gap-1 px-gutter-sm py-1 bg-dark-surface-container border border-dark-outline-variant rounded-sm font-label text-label-sm text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-label-md" aria-hidden="true">
              route
            </span>
            <span>Follow Meera&apos;s 31-day RTI story · Sample civic guide</span>
          </span>

          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-dark-on-surface text-balance">
            {lang === "hi"
              ? "सड़क टूटी है। पूछिए पैसा कहाँ गया।"
              : "The road is broken. Ask where the money went."}
          </h1>

          <p className="font-body text-body-lg text-dark-on-surface-variant max-w-2xl text-pretty">
            India&apos;s Right to Information Act gives every citizen a 30-day legal clock to inspect public bills, contractor logs, and official decisions. Practice filing, tracking, and appealing—step by step.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-xs">
            {user ? (
              <Link href={startHref} className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-outline"><span>Start a request</span><span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span></Link>
            ) : (
              <AuthModalTrigger mode="register" returnTo={startHref} className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-outline"><span>Start a request</span><span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span></AuthModalTrigger>
            )}

            <Link
              href="/track"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-xl py-gutter-sm bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant font-label text-label-lg rounded-sm hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary"
            >
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                search
              </span>
              <span>Track a request</span>
            </Link>
          </div>
        </section>
      </div>

      {/* Overlapping 2x2 Story Showcase Frame */}
      <section
        id="how-it-works"
        aria-label="Meera's 31-day RTI journey"
        className="max-w-[1140px] w-full mx-auto px-gutter-md md:px-gutter-xl -mt-28 md:-mt-32 relative z-10"
      >
        <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-md p-gutter-md md:p-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {/* Chapter 2 (Day 0) */}
          <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-cobalt-tint text-on-cobalt-tint font-mono text-label-sm rounded-sm tabular-nums">
                DAY 0 · FILING
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sample rewrite
              </span>
            </div>

            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Ask for records, not arguments
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <div className="p-gutter-sm bg-coral border border-light-outline-variant rounded-sm">
                <p className="font-label text-label-sm text-on-coral mb-1">Crossed out</p>
                <p className="font-body text-body-md text-on-coral line-through">
                  &ldquo;Why is Station Road full of potholes? Who is corrupt?&rdquo;
                </p>
              </div>
              <div className="p-gutter-sm bg-acid-lime border border-light-outline-variant rounded-sm">
                <p className="font-label text-label-sm text-on-acid-lime mb-1">Clear RTI request</p>
                <p className="font-body text-body-md text-on-acid-lime">
                  &ldquo;Certified copy of Station Road bill &amp; JE sign-off.&rdquo;
                </p>
              </div>
            </div>
          </article>

          {/* Chapter 3 (Days 1 to 30) */}
          <article
            id="track"
            className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-acid-lime text-on-acid-lime font-mono text-label-sm rounded-sm tabular-nums whitespace-nowrap shrink-0">
                DAYS 1–30 · CLOCK
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                48h for life or liberty
              </span>
            </div>

            <div className="flex items-start justify-between gap-gutter-md">
              <div>
                <p className="font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-dark-primary">
                  RTI-2026-041892
                </p>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Station Road resurfacing invoices
                </h2>
              </div>
              <div className="shrink-0 text-right">
                <span className="font-display text-display-md-mobile tabular-nums text-light-on-surface dark:text-dark-on-surface leading-none">
                  12
                </span>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  days left
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <p className="font-mono text-label-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  Day 0
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Submitted
                </p>
              </div>
              <div className="text-center">
                <p className="font-mono text-label-sm tabular-nums text-electric-cobalt dark:text-dark-primary">
                  Day 18
                </p>
                <p className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  Under review
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-label-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  Day 30
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Due 19 Dec
                </p>
              </div>
            </div>
          </article>

          {/* Chapter 4 (Day 31) */}
          <article className="bg-coral border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-light-outline text-light-surface font-mono text-label-sm rounded-sm tabular-nums">
                DAY 31 · SILENCE
              </span>
              <span className="font-label text-label-sm text-on-coral">Zero appeal fee</span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-on-coral">
                No reply by Day 30? File a First Appeal.
              </h2>
              <p className="font-body text-body-md text-on-coral text-pretty">
                Deemed refusal triggers your right to escalate to the First Appellate Authority within 30 days—with no extra fee.
              </p>
            </div>
          </article>

          {/* Signature Case Line Summary Panel */}
          <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                The Case Line · Always know the next step
              </span>
              <span className="material-symbols-outlined text-electric-cobalt dark:text-dark-primary" aria-hidden="true">
                route
              </span>
            </div>

            <div className="relative flex items-center justify-between py-gutter-sm">
              <div
                className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-light-outline-variant dark:bg-dark-outline-variant"
                aria-hidden="true"
              />
              <div
                className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-electric-cobalt w-[66%]"
                aria-hidden="true"
              />
              <span className="relative z-10 w-4 h-4 rounded-full bg-electric-cobalt border-2 border-light-surface" />
              <span className="relative z-10 w-4 h-4 rounded-full bg-electric-cobalt border-2 border-light-surface" />
              <span className="relative z-10 w-5 h-5 rounded-full bg-electric-cobalt border-2 border-light-surface flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-on-electric-cobalt" />
              </span>
              <span className="relative z-10 w-4 h-4 rounded-full bg-light-surface border-2 border-light-outline-variant" />
            </div>

            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Every case screen tracks statutory days elapsed, officer handoffs, and the exact window to appeal.
            </p>
          </article>
        </div>
      </section>

      {/* Main Editorial Content Below Showcase */}
      <main className="max-w-[1140px] w-full mx-auto px-gutter-md md:px-gutter-xl py-section flex flex-col gap-section">
        {/* Chapter 5: What RTI can and cannot do */}
        <section aria-labelledby="rti-scope-heading" className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs max-w-2xl">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Know the Act
            </span>
            <h2
              id="rti-scope-heading"
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface"
            >
              What RTI can and cannot do
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            <article className="bg-lime-tint border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-on-lime-tint" aria-hidden="true">
                  check_circle
                </span>
                <h3 className="font-headline text-headline-md text-on-lime-tint">
                  What RTI can ask for
                </h3>
              </div>
              <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-on-lime-tint">
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    done
                  </span>
                  <span>Certified copies of bills, tenders, measurement books, and audit reports.</span>
                </li>
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    done
                  </span>
                  <span>Inspection of physical works, registers, or samples of materials used.</span>
                </li>
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    done
                  </span>
                  <span>Status and file notings on your pending ration, pension, or civic application.</span>
                </li>
              </ul>
            </article>

            <article className="bg-coral border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-on-coral" aria-hidden="true">
                  cancel
                </span>
                <h3 className="font-headline text-headline-md text-on-coral">
                  What RTI cannot do
                </h3>
              </div>
              <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-on-coral">
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    close
                  </span>
                  <span>Answer hypothetical &ldquo;why&rdquo; questions or demand opinions not held on file.</span>
                </li>
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    close
                  </span>
                  <span>Act as a grievance portal to directly order road repairs or punish officials.</span>
                </li>
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    close
                  </span>
                  <span>Force disclosure of personal third-party privacy or national security records.</span>
                </li>
              </ul>
            </article>
          </div>
        </section>

        {/* Chapter 6: FAQ Accordion */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"
        >
          <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Common questions
            </span>
            <h2
              id="faq-heading"
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Frequently asked
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Plain-language answers on fees, deadlines, and how this practice portal works.
            </p>
          </div>

          <div className="lg:col-span-8 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            <details open className="group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>1. How much does filing an RTI request cost?</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                The standard application fee is ₹10 for central public authorities. Citizens holding a valid Below Poverty Line (BPL) card are completely exempt from fees.
              </p>
            </details>

            <details className="group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>2. How long does the officer have to reply?</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                30 days from receipt by the Public Information Officer—or 48 hours if the information concerns a person&apos;s life or liberty.
              </p>
            </details>

            <details className="group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>3. What if I am not sure which department holds the record?</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                Under Section 6(3), if you file with the wrong public authority, the receiving officer must transfer your request to the right department within 5 days.
              </p>
            </details>

            <details className="group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>4. Can I file in Hindi or another regional language?</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                Yes. You can write your RTI request in English, Hindi, or the official language of the state where the public authority is located.
              </p>
            </details>

            <details className="group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>5. Does RTI One send real legal applications?</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                No. RTI One is a simulated practice workspace designed to help citizens, officers, and students learn the RTI workflow using sample Indian civic records.
              </p>
            </details>
          </div>
        </section>

        {/* Chapter 7: Closing CTA */}
        <section
          id="start"
          className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg"
        >
          <div className="flex flex-col gap-gutter-xs max-w-xl">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Ready to draft your first practice request?
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Start with a guided question, or inspect how we handle your practice data in our plain-language{" "}
              <Link href="/privacy" className="text-electric-cobalt dark:text-dark-primary underline font-label">
                Privacy notice
              </Link>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            {user ? (
              <Link href={startHref} className="inline-flex items-center justify-center min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-outline"><span>Start a request</span></Link>
            ) : (
              <AuthModalTrigger mode="register" returnTo={startHref} className="inline-flex items-center justify-center min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-outline"><span>Start a request</span></AuthModalTrigger>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="max-w-[1140px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
              science
            </span>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              RTI One is a simulated practice workspace. Sample Indian civic records only—not an official government portal.
            </p>
          </div>
          <div className="flex items-center gap-gutter-lg">
            <Link
              href="/privacy"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:underline min-h-[44px] inline-flex items-center"
            >
              Privacy
            </Link>
            <a
              href="#faq"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:underline min-h-[44px] inline-flex items-center"
            >
              FAQ
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
