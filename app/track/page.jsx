"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLang } from "@/components/language-switcher";
import { AuthModalTrigger } from "@/components/auth-modal";
import { CaseLine, computeCaseTiming } from "@/components/case-line";
import { formatDateLocale, statusLabel } from "@/lib/i18n";

const SAMPLE_CASE = {
  reference: "RTI-2026-041892",
  subject: "Station Road resurfacing invoices",
  department: "PWD Ward 14",
  status: "under_review",
  createdAt: new Date(Date.now() - 18 * 86400000).toISOString(),
  deadline: {
    days: 30,
    dueAt: new Date(Date.now() + 12 * 86400000).toISOString(),
    completed: false,
    deemedRefusal: false,
  },
  isSample: true,
};

function TrackContent() {
  const { lang, setLang } = useLang();
  const searchParams = useSearchParams();
  const initialRef = searchParams?.get("ref") || "";

  const [refInput, setRefInput] = useState(initialRef || "RTI-2026-041892");
  const [record, setRecord] = useState(SAMPLE_CASE);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(
      document.documentElement.classList.contains("dark") ||
        document.documentElement.dataset.theme === "dark"
    );
  }, []);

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

  async function lookup(targetRef) {
    const cleaned = (targetRef || "").trim().toUpperCase();
    if (!cleaned) return;
    setError("");
    setLoading(true);
    try {
      const r = await fetch(`/api/applications/track/${encodeURIComponent(cleaned)}`, {
        cache: "no-store",
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.application) {
        if (cleaned === SAMPLE_CASE.reference) {
          setRecord(SAMPLE_CASE);
          return;
        }
        setError(d.error || "Application not found or sign-in required for private records.");
        return;
      }
      setRecord({
        reference: d.application.referenceNumber,
        subject: d.application.subject,
        department: d.application.department,
        status: d.application.status,
        createdAt: d.application.submittedAt,
        officialResponse: d.application.officialResponse,
        deadline: {
          days: 30,
          dueAt: new Date(
            new Date(d.application.submittedAt).getTime() + 30 * 86400000
          ).toISOString(),
          completed: Boolean(d.application.officialResponse?.body || d.application.status === "closed"),
        },
        isSample: false,
      });
    } catch {
      setError("Could not look up reference right now.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialRef) {
      void lookup(initialRef);
    }
  }, [initialRef]);

  const timing = computeCaseTiming(record);

  return (
    <div className="min-h-screen flex flex-col justify-between max-w-[460px] mx-auto bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body">
      {/* Compact Mobile Header */}
      <header className="px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
        <Link
          href="/"
          className="flex items-center gap-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 bg-electric-cobalt text-on-electric-cobalt font-display text-headline-sm rounded-sm">
            R
          </span>
          <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
            RTI One
          </span>
        </Link>

        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            className="inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
            aria-label="Switch language"
          >
            <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">
              translate
            </span>
            <span>{lang === "hi" ? "हिन्दी / EN" : "EN / हिं"}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex items-center justify-center w-11 h-11 border border-light-outline-variant dark:border-dark-outline-variant rounded-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
              {isDark ? "light_mode" : "dark_mode"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Mobile Tracking Flow */}
      <main className="flex-1 px-gutter-md py-gutter-lg flex flex-col gap-gutter-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void lookup(refInput);
          }}
          className="flex flex-col gap-gutter-xs"
          role="search"
        >
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Track RTI reference number
            </span>
            <div className="flex items-center gap-gutter-xs">
              <div className="relative flex-1 flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3 text-light-on-surface-variant pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="text"
                  value={refInput}
                  onChange={(e) => setRefInput(e.target.value)}
                  placeholder="RTI-2026-041892"
                  className="min-h-[44px] w-full pl-10 pr-gutter-sm py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-mono text-mono-md tabular-nums focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] px-gutter-md bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm shrink-0 hover:opacity-90 disabled:opacity-60"
              >
                <span>{loading ? "..." : "Check"}</span>
              </button>
            </div>
          </label>
          {error && <p className="font-label text-label-sm text-on-coral">{error}</p>}
        </form>

        {/* Featured Tracking Card with Case Line */}
        <article className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="inline-flex items-center gap-1 self-start px-gutter-sm py-0.5 bg-acid-lime text-on-acid-lime font-label text-label-sm rounded-sm whitespace-nowrap shrink-0">
                <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">
                  schedule
                </span>
                <span>{statusLabel(record.status, lang)}</span>
              </span>
              <p className="font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-dark-primary">
                {record.reference}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-display text-display-md-mobile tabular-nums text-light-on-surface dark:text-dark-on-surface leading-none">
                {timing.remainingDays}
              </span>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                days left
              </p>
            </div>
          </div>

          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
            {lang === "hi" && record.isSample
              ? "स्टेशन रोड मरम्मत के बिल और भुगतान विवरण"
              : record.subject}
          </h1>

          <CaseLine app={record} compact />

          <dl className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Public Authority
              </dt>
              <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right">
                {record.department}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Due date
              </dt>
              <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right">
                {formatDateLocale(timing.due, lang)}
              </dd>
            </div>
          </dl>
        </article>

        {/* Next Step Editorial Card */}
        <article className="bg-coral border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined shrink-0 text-on-coral" aria-hidden="true">
              gavel
            </span>
            <h2 className="font-headline text-headline-sm text-on-coral">
              If no reply by Day 30
            </h2>
          </div>
          <p className="font-body text-body-md text-on-coral text-pretty">
            Deemed refusal opens your 30-day First Appeal window automatically—at zero extra fee.
          </p>
          <AuthModalTrigger
            mode="login"
            className="inline-flex items-center justify-center min-h-[44px] px-gutter-md py-gutter-sm bg-light-outline text-light-surface font-label text-label-lg rounded-sm self-start"
          >
            <span>Sign in for alerts</span>
          </AuthModalTrigger>
        </article>
      </main>

      {/* Compact Mobile Footer */}
      <footer className="px-gutter-md py-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm">
        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {record.isSample ? "Sample civic record · RTI One" : "RTI One Tracking"}
        </p>
        <Link
          href="/"
          className="font-label text-label-sm text-electric-cobalt dark:text-dark-primary hover:underline min-h-[44px] inline-flex items-center"
        >
          Home
        </Link>
      </footer>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="p-8 font-body">Loading tracker...</div>}>
      <TrackContent />
    </Suspense>
  );
}
