"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatedCounter, BackToTop, ProgressBar, Reveal, RevealStagger, ScrollProgress } from "@/components/motion/primitives";
import { LogOut } from "lucide-react";
import { useLang } from "@/components/language-switcher";
import { AuthModalTrigger, useAuthSession, roleDashboardPath } from "@/components/auth-modal";

export default function LandingPage() {
  const { lang, setLang } = useLang();
  const isHi = lang === "hi";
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
      <ScrollProgress />
      <BackToTop label={isHi ? "ऊपर जाएं" : "Back to top"} />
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
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  signOut?.();
                }}
                className="inline-flex items-center justify-center gap-1 min-h-[44px] border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              >
                <LogOut size={16} aria-hidden="true" />
                {lang === "hi" ? "साइन आउट" : "Sign out"}
              </button>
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
        <Image
          src="/images/hero-highway.jpg"
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          quality={85}
          draggable={false}
          className="motion-hero-media object-cover object-[center_45%] opacity-90 dark:opacity-70 brightness-100 dark:brightness-90 contrast-105 saturate-100 dark:saturate-90 transition-[opacity,filter] duration-300 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,20,23,0.04)_0%,rgba(20,20,23,0.28)_100%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(12,12,15,0.24)_0%,rgba(12,12,15,0.58)_100%)] transition-colors duration-300 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-dark-surface/35 via-dark-surface/15 to-dark-surface/75 dark:from-dark-surface/60 dark:via-dark-surface/40 dark:to-dark-surface/90 transition-colors duration-300 pointer-events-none"
        />

        {/* Top Site Header */}
        <header className="relative z-10 max-w-[1180px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-sm md:flex-wrap">
          <div className="flex items-center gap-gutter-xs shrink-0">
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
              <span className="inline-flex items-center justify-center w-9 h-9 bg-electric-cobalt text-on-electric-cobalt font-display text-headline-sm rounded-sm shrink-0">
                R
              </span>
              <span className="font-headline text-headline-sm text-dark-on-surface whitespace-nowrap">
                RTI One
              </span>
            </Link>
          </div>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-lg">
            <a
              href="#how-it-works"
              className="motion-link font-label text-label-md text-dark-on-surface-variant hover:text-dark-on-surface min-h-[44px] inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm"
            >
              {isHi ? "यह कैसे काम करता है" : "How it works"}
            </a>
            <a
              href="#faq"
              className="motion-link font-label text-label-md text-dark-on-surface-variant hover:text-dark-on-surface min-h-[44px] inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm"
            >
              {isHi ? "सामान्य प्रश्न" : "FAQ"}
            </a>
            <Link
              href="/track"
              className="motion-link font-label text-label-md text-dark-on-surface-variant hover:text-dark-on-surface min-h-[44px] inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm"
            >
              {isHi ? "आवेदन ट्रैक करें" : "Track a request"}
            </Link>
          </nav>

          <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-sm border border-dark-outline-variant rounded-sm font-label text-label-md text-dark-on-surface hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary whitespace-nowrap"
            >
              <span className="sr-only">Switch language: </span>
              <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                translate
              </span>
              <span className="sm:hidden">{lang === "hi" ? "हिं / EN" : "EN / हिं"}</span>
              <span className="hidden sm:inline">{lang === "hi" ? "हिन्दी / EN" : "EN / हिन्दी"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center w-11 h-11 border border-dark-outline-variant rounded-sm text-dark-on-surface hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary shrink-0"
            >
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                {isDark ? "light_mode" : "dark_mode"}
              </span>
            </button>

            {user ? (
              <>
                <Link href={roleDashboardPath(user.role)} className="hidden md:inline-flex items-center justify-center min-h-[44px] px-gutter-md font-label text-label-md text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm">{isHi ? "कार्यक्षेत्र" : "Workspace"}</Link>
                <button type="button" onClick={() => signOut?.()} className="hidden md:inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-md font-label text-label-md text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm">
                  <LogOut size={16} aria-hidden="true" />
                  {isHi ? "साइन आउट" : "Sign out"}
                </button>
              </>
            ) : (
              <AuthModalTrigger mode="login" className="hidden md:inline-flex items-center justify-center min-h-[44px] px-gutter-md font-label text-label-md text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded-sm">{isHi ? "साइन इन" : "Sign in"}</AuthModalTrigger>
            )}

            {user ? (
              <Link href={startHref} className="motion-btn motion-btn-primary hidden md:inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-outline"><span>{isHi ? "आवेदन दर्ज करें" : "File a request"}</span></Link>
            ) : (
              <AuthModalTrigger mode="register" returnTo={startHref} className="motion-btn motion-btn-primary hidden md:inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-outline"><span>{isHi ? "आवेदन दर्ज करें" : "File a request"}</span></AuthModalTrigger>
            )}
          </div>
        </header>

        {/* Centered Hero Section */}
        <section
          id="top"
          className="relative z-10 max-w-4xl mx-auto px-gutter-md pt-gutter-xl pb-gutter-lg text-center flex flex-col items-center gap-gutter-lg"
        >
          <h1
            className="motion-enter font-display text-display-lg-mobile md:text-display-lg text-dark-on-surface text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]"
            style={{ "--motion-delay": "40ms" }}
          >
            {lang === "hi"
              ? "सड़क टूटी है। पूछिए पैसा कहाँ गया।"
              : "The road is broken. Ask where the money went."}
          </h1>

          <p
            className="motion-enter font-body text-body-lg text-dark-on-surface/90 dark:text-dark-on-surface-variant max-w-2xl text-pretty drop-shadow-[0_1px_8px_rgba(0,0,0,0.55)]"
            style={{ "--motion-delay": "150ms" }}
          >
            {isHi
              ? "भारत का सूचना का अधिकार अधिनियम हर नागरिक को सार्वजनिक बिल, ठेकेदार लॉग और आधिकारिक निर्णयों की जांच के लिए 30 दिन की वैधानिक समय-सीमा देता है। कदम दर कदम आवेदन, ट्रैकिंग और अपील करें।"
              : "India’s Right to Information Act gives every citizen a 30-day legal clock to inspect public bills, contractor logs, and official decisions. Practice filing, tracking, and appealing—step by step."}
          </p>

          <div
            className="motion-enter flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-xs"
            style={{ "--motion-delay": "260ms" }}
          >
            {user ? (
              <Link href={startHref} className="motion-btn motion-btn-primary inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-outline"><span>{isHi ? "अनुरोध शुरू करें" : "Start a request"}</span><span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span></Link>
            ) : (
              <AuthModalTrigger mode="register" returnTo={startHref} className="motion-btn motion-btn-primary inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-outline"><span>{isHi ? "अनुरोध शुरू करें" : "Start a request"}</span><span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span></AuthModalTrigger>
            )}

          </div>
        </section>
      </div>

      {/* Four-part story showcase */}
      <section
        id="how-it-works"
        aria-label="A sample RTI request journey"
        className="max-w-[1140px] w-full mx-auto px-gutter-md md:px-gutter-xl -mt-28 md:-mt-32 relative z-10"
      >
        <RevealStagger delayMs={220} staggerMs={110} className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-md p-gutter-md md:p-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-start">
          {/* Chapter 2 (Day 0) */}
          <article className="motion-card bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-cobalt-tint text-on-cobalt-tint font-mono text-label-sm rounded-sm tabular-nums">
                {isHi ? "दिन 0 · आवेदन" : "DAY 0 · FILING"}
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isHi ? "नमूना पुनर्लेखन" : "Sample rewrite"}
              </span>
            </div>

            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "चिंता को अभिलेख अनुरोध में बदलें" : "Turn a concern into a records request"}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <div className="p-gutter-sm bg-coral border border-light-outline-variant rounded-sm">
                <p className="font-label text-label-sm text-on-coral mb-1">{isHi ? "हटाया गया" : "Crossed out"}</p>
                <p className="font-body text-body-md text-on-coral line-through">
                  {isHi
                    ? <>&ldquo;स्टेशन रोड गड्ढों से क्यों भरा है? कौन भ्रष्ट है?&rdquo;</>
                    : <>&ldquo;Why is Station Road full of potholes? Who is corrupt?&rdquo;</>}
                </p>
              </div>
              <div className="p-gutter-sm bg-acid-lime border border-light-outline-variant rounded-sm">
                <p className="font-label text-label-sm text-on-acid-lime mb-1">{isHi ? "स्पष्ट आरटीआई अनुरोध" : "Clear RTI request"}</p>
                <p className="font-body text-body-md text-on-acid-lime">
                  {isHi
                    ? <>&ldquo;स्टेशन रोड बिल और JE हस्ताक्षर की प्रमाणित प्रति।&rdquo;</>
                    : <>&ldquo;Certified copy of Station Road bill &amp; JE sign-off.&rdquo;</>}
                </p>
              </div>
            </div>
          </article>

          {/* Chapter 3 (Days 1 to 30) */}
          <article
            id="track"
            className="motion-card bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-acid-lime text-on-acid-lime font-mono text-label-sm rounded-sm tabular-nums whitespace-nowrap shrink-0">
                {isHi ? "दिन 1–30 · घड़ी" : "DAYS 1–30 · CLOCK"}
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isHi ? "जीवन या स्वतंत्रता के लिए 48 घंटे" : "48h for life or liberty"}
              </span>
            </div>

            <div className="flex items-start justify-between gap-gutter-md">
              <div>
                <p className="font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-dark-primary">
                  RTI-2026-041892
                </p>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "स्टेशन रोड मरम्मत के चालान" : "Station Road resurfacing invoices"}
                </h2>
              </div>
              <div className="shrink-0 text-right">
                <span className="font-display text-display-md-mobile tabular-nums text-light-on-surface dark:text-dark-on-surface leading-none">
                  <AnimatedCounter value={12} />
                </span>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isHi ? "दिन शेष" : "days left"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <p className="font-mono text-label-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "दिन 0" : "Day 0"}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isHi ? "प्रस्तुत" : "Submitted"}
                </p>
              </div>
              <div className="text-center">
                <p className="font-mono text-label-sm tabular-nums text-electric-cobalt dark:text-dark-primary">
                  {isHi ? "दिन 18" : "Day 18"}
                </p>
                <p className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "समीक्षाधीन" : "Under review"}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-label-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "दिन 30" : "Day 30"}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isHi ? "अंतिम तिथि 19 दिस॰" : "Due 19 Dec"}
                </p>
              </div>
            </div>
          </article>

          {/* Appeal guidance */}
          <article className="motion-card bg-coral border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-light-outline text-light-surface font-mono text-label-sm rounded-sm tabular-nums">
                {isHi ? "समय-सीमा बीतने पर" : "IF A DEADLINE PASSES"}
              </span>
              <span className="font-label text-label-sm text-on-coral">{isHi ? "अपील आवेदन शुल्क शून्य" : "No appeal application fee"}</span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-on-coral">
                {isHi ? "समय-सीमा चूकने पर अगला कदम उपलब्ध है" : "A missed deadline has a next step"}
              </h2>
              <p className="font-body text-body-md text-on-coral text-pretty">
                {isHi
                  ? "नागरिक कार्यक्षेत्र में अपने मामले की समयरेखा और अपील विकल्प देखें। प्रथम अपील पर कोई आवेदन शुल्क नहीं है।"
                  : "Check your case timeline and appeal options in the citizen workspace. First Appeals have no application fee."}
              </p>
            </div>
          </article>

          {/* Signature Case Line Summary Panel */}
          <article className="motion-card bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                {isHi ? "केस लाइन · हमेशा अगला कदम जानें" : "The Case Line · Always know the next step"}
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
              <ProgressBar
                value={66}
                max={100}
                className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1"
                barClassName="bg-electric-cobalt"
              />
              <span className="relative z-10 w-4 h-4 rounded-full bg-electric-cobalt border-2 border-light-surface" />
              <span className="relative z-10 w-4 h-4 rounded-full bg-electric-cobalt border-2 border-light-surface" />
              <span className="relative z-10 w-5 h-5 rounded-full bg-electric-cobalt border-2 border-light-surface flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-on-electric-cobalt" />
              </span>
              <span className="relative z-10 w-4 h-4 rounded-full bg-light-surface border-2 border-light-outline-variant" />
            </div>

            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi
                ? "हर केस स्क्रीन बीते हुए वैधानिक दिन, अधिकारी हस्तांतरण और अपील की सटीक अवधि दिखाती है।"
                : "Every case screen tracks statutory days elapsed, officer handoffs, and the exact window to appeal."}
            </p>
          </article>
        </RevealStagger>
      </section>

      {/* Main Editorial Content Below Showcase */}
      <main className="max-w-[1140px] w-full mx-auto px-gutter-md md:px-gutter-xl py-section flex flex-col gap-section">
        {/* Chapter 5: What RTI can and cannot do */}
        <section aria-labelledby="rti-scope-heading" className="flex flex-col gap-gutter-lg">
          <Reveal className="flex flex-col gap-gutter-xs max-w-2xl">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi ? "अधिनियम जानें" : "Know the Act"}
            </span>
            <h2
              id="rti-scope-heading"
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface"
            >
              {isHi ? "आरटीआई क्या कर सकता है और क्या नहीं" : "What RTI can and cannot do"}
            </h2>
          </Reveal>

          <RevealStagger className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-start">
            <article className="motion-card bg-lime-tint border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-on-lime-tint" aria-hidden="true">
                  check_circle
                </span>
                <h3 className="font-headline text-headline-md text-on-lime-tint">
                  {isHi ? "आरटीआई से क्या मांगा जा सकता है" : "What RTI can ask for"}
                </h3>
              </div>
              <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-on-lime-tint">
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    done
                  </span>
                  <span>{isHi ? "बिल, निविदाएं, माप पुस्तिकाएं और ऑडिट रिपोर्ट की प्रमाणित प्रतियां।" : "Certified copies of bills, tenders, measurement books, and audit reports."}</span>
                </li>
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    done
                  </span>
                  <span>{isHi ? "भौतिक कार्यों, रजिस्टरों या प्रयुक्त सामग्री के नमूनों का निरीक्षण।" : "Inspection of physical works, registers, or samples of materials used."}</span>
                </li>
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    done
                  </span>
                  <span>{isHi ? "आपके लंबित राशन, पेंशन या नागरिक आवेदन की स्थिति और फ़ाइल टिप्पणियां।" : "Status and file notings on your pending ration, pension, or civic application."}</span>
                </li>
              </ul>
            </article>

            <article className="motion-card bg-coral border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-on-coral" aria-hidden="true">
                  cancel
                </span>
                <h3 className="font-headline text-headline-md text-on-coral">
                  {isHi ? "आरटीआई क्या नहीं कर सकता" : "What RTI cannot do"}
                </h3>
              </div>
              <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-on-coral">
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    close
                  </span>
                  <span>{isHi ? "काल्पनिक \"क्यों\" प्रश्न पूछना या ऐसी राय मांगना जो फ़ाइल में दर्ज नहीं है।" : <>Answer hypothetical &ldquo;why&rdquo; questions or demand opinions not held on file.</>}</span>
                </li>
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    close
                  </span>
                  <span>{isHi ? "सड़क मरम्मत का सीधा आदेश देने या अधिकारियों को दंडित करने के लिए शिकायत पोर्टल के रूप में कार्य करना।" : "Act as a grievance portal to directly order road repairs or punish officials."}</span>
                </li>
                <li className="flex items-start gap-gutter-xs">
                  <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5" aria-hidden="true">
                    close
                  </span>
                  <span>{isHi ? "तृतीय-पक्ष की व्यक्तिगत गोपनीयता या राष्ट्रीय सुरक्षा अभिलेखों का प्रकटीकरण बाध्य करना।" : "Force disclosure of personal third-party privacy or national security records."}</span>
                </li>
              </ul>
            </article>
          </RevealStagger>
        </section>

        {/* Chapter 6: FAQ Accordion */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"
        >
          <Reveal className="lg:col-span-4 flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi ? "सामान्य प्रश्न" : "Common questions"}
            </span>
            <h2
              id="faq-heading"
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface"
            >
              {isHi ? "शुल्क, समय-सीमा और आवेदन" : "Fees, timelines & filing"}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              {isHi
                ? "आवेदन संबंधी सामान्य प्रश्नों और आरटीआई कार्यक्षेत्र के काम करने के तरीके पर त्वरित मार्गदर्शन।"
                : "Quick guidance on common filing questions and how the RTI workspace works."}
            </p>
          </Reveal>

          <Reveal className="lg:col-span-8 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            <details open className="motion-details group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>{isHi ? "1. आरटीआई आवेदन दायर करने का शुल्क कितना है?" : "1. How much does filing an RTI request cost?"}</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                {isHi
                  ? "केंद्रीय सार्वजनिक प्राधिकरणों के लिए मानक आवेदन शुल्क ₹10 है। वैध गरीबी रेखा से नीचे (BPL) कार्ड धारक नागरिक शुल्क से पूरी तरह मुक्त हैं।"
                  : "The standard application fee is ₹10 for central public authorities. Citizens holding a valid Below Poverty Line (BPL) card are completely exempt from fees."}
              </p>
            </details>

            <details className="motion-details group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>{isHi ? "2. अधिकारी को उत्तर देने में कितना समय लगता है?" : "2. How long does the officer have to reply?"}</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                {isHi
                  ? "जन सूचना अधिकारी को प्राप्ति से 30 दिन—या यदि जानकारी किसी व्यक्ति के जीवन या स्वतंत्रता से संबंधित हो तो 48 घंटे।"
                  : "30 days from receipt by the Public Information Officer—or 48 hours if the information concerns a person's life or liberty."}
              </p>
            </details>

            <details className="motion-details group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>{isHi ? "3. यदि मुझे नहीं पता कि अभिलेख किस विभाग के पास है?" : "3. What if I am not sure which department holds the record?"}</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                {isHi
                  ? "धारा 6(3) के अंतर्गत, यदि आप गलत सार्वजनिक प्राधिकरण में आवेदन करते हैं, तो प्राप्तकर्ता अधिकारी को 5 दिनों के भीतर आपका अनुरोध सही विभाग को स्थानांतरित करना होगा।"
                  : "Under Section 6(3), if you file with the wrong public authority, the receiving officer must transfer your request to the right department within 5 days."}
              </p>
            </details>

            <details className="motion-details group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>{isHi ? "4. क्या मैं हिंदी या किसी अन्य क्षेत्रीय भाषा में आवेदन कर सकता हूँ?" : "4. Can I file in Hindi or another regional language?"}</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                {isHi
                  ? "हाँ। आप अपना आरटीआई अनुरोध अंग्रेजी, हिंदी या उस राज्य की राजभाषा में लिख सकते हैं जहाँ सार्वजनिक प्राधिकरण स्थित है।"
                  : "Yes. You can write your RTI request in English, Hindi, or the official language of the state where the public authority is located."}
              </p>
            </details>

            <details className="motion-details group p-gutter-lg">
              <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none min-h-[44px] font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
                <span>{isHi ? "5. मैं अपना अनुरोध कैसे ट्रैक करूँ या प्रथम अपील कैसे दायर करूँ?" : "5. How do I track my request or file a first appeal?"}</span>
                <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm max-w-prose">
                {isHi
                  ? "आप ट्रैकिंग पृष्ठ पर संदर्भ संख्या से किसी भी आवेदन की स्थिति देख सकते हैं, और वैधानिक समय-सीमा में उत्तर न मिलने पर अपने डैशबोर्ड से धारा 19 प्रथम अपील दायर कर सकते हैं।"
                  : "You can track any application using its reference number on the tracking page, and file a Section 19 first appeal from your dashboard if no reply arrives within the statutory deadline."}
              </p>
            </details>
          </Reveal>
        </section>

        {/* Chapter 7: Closing CTA */}
        <Reveal
          as="section"
          id="start"
          className="motion-card bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg"
        >
          <div className="flex flex-col gap-gutter-xs max-w-xl">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              {isHi ? "अपना आरटीआई अनुरोध शुरू करें" : "Start your RTI request"}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi ? (
                <>
                  निर्देशित संकेतों के साथ अनुरोध लिखें, या हमारी{" "}
                  <Link href="/privacy" className="text-electric-cobalt dark:text-dark-primary underline font-label">
                    गोपनीयता सूचना
                  </Link>{" "}
                  में पढ़ें कि हम आपका डेटा कैसे संभालते हैं।
                </>
              ) : (
                <>
                  Draft a request with guided prompts, or read how we handle your data in our{" "}
                  <Link href="/privacy" className="text-electric-cobalt dark:text-dark-primary underline font-label">
                    Privacy notice
                  </Link>
                  .
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            {user ? (
              <Link href={startHref} className="motion-btn motion-btn-primary inline-flex items-center justify-center min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-outline"><span>{isHi ? "अनुरोध शुरू करें" : "Start a request"}</span></Link>
            ) : (
              <AuthModalTrigger mode="register" returnTo={startHref} className="motion-btn motion-btn-primary inline-flex items-center justify-center min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-outline"><span>{isHi ? "अनुरोध शुरू करें" : "Start a request"}</span></AuthModalTrigger>
            )}
          </div>
        </Reveal>
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="max-w-[1140px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined shrink-0 text-light-on-surface-variant" aria-hidden="true">
              account_balance
            </span>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi
                ? "RTI One — आरटीआई अधिनियम, 2005 के अनुरूप सूचना का अधिकार आवेदन, ट्रैकिंग और अपील कार्यक्षेत्र।"
                : "RTI One — Right to Information filing, tracking, and appeals workspace aligned with the RTI Act, 2005."}
            </p>
          </div>
          <div className="flex items-center gap-gutter-lg">
            <Link
              href="/privacy"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:underline min-h-[44px] inline-flex items-center"
            >
              {isHi ? "गोपनीयता" : "Privacy"}
            </Link>
            <a
              href="#faq"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:underline min-h-[44px] inline-flex items-center"
            >
              {isHi ? "सामान्य प्रश्न" : "FAQ"}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
