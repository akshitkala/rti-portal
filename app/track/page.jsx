"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLang } from "@/components/language-switcher";
import { AuthModalTrigger, useAuthSession } from "@/components/auth-modal";
import { TrackResultSkeleton } from "@/components/loading-states";
import { InlineErrorBanner } from "@/components/error-states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { CaseLine, computeCaseTiming } from "@/components/case-line";
import { AnimatedCounter, CopyButton } from "@/components/motion/primitives";
import { formatDateLocale, statusLabel, translateApiMessage } from "@/lib/i18n";

function sampleDueAt() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date());
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  // Day 30 is the end of the 11th calendar day after Day 18; ceil() still shows 12 days left.
  return new Date(Date.UTC(Number(date.year), Number(date.month) - 1, Number(date.day) + 11, 18, 29, 59, 999));
}

const SAMPLE_CASE = {
  reference: "RTI-2026-041892",
  subject: "Station Road resurfacing invoices",
  department: "PWD Ward 14",
  status: "under_review",
  createdAt: new Date(Date.now() - 18 * 86400000).toISOString(),
  deadline: {
    days: 30,
    dueAt: sampleDueAt().toISOString(),
    completed: false,
    deemedRefusal: false,
  },
  isSample: true,
};

function TrackContent() {
  const { lang, setLang } = useLang();
  const auth = useAuthSession();
  const user = auth?.user;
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
        setError(
          d.error
            ? translateApiMessage(d.error, lang)
            : lang === "hi"
            ? "आवेदन नहीं मिला या निजी अभिलेखों के लिए साइन इन आवश्यक है।"
            : "Application not found or sign-in required for private records."
        );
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
      setError(
        lang === "hi"
          ? "अभी संदर्भ संख्या की जांच नहीं हो सकी।"
          : "Could not look up reference right now."
      );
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
  const isHi = lang === "hi";
  const statusText = record.officialResponse?.body
    ? record.officialResponse.body
    : record.officialResponse
      ? isHi
        ? "आधिकारिक जवाब जारी कर दिया गया है। पूरा विवरण देखने के लिए आवेदक के रूप में साइन इन करें।"
        : "Official response has been issued. Sign in as the applicant to view full details."
      : record.isSample
      ? isHi
        ? "अभी अंतिम जवाब अपलोड नहीं हुआ है। जन सूचना अधिकारी आर. के. वर्मा (लोक निर्माण वार्ड 14) ने दिन 18 को लेखा विभाग से ठेकेदार बही मँगवाई है।"
        : "No final reply uploaded yet. PIO R. K. Verma (PWD Ward 14) requested the contractor ledger from Accounts on Day 18."
      : isHi
        ? "आवेदन वर्तमान में संबंधित जन सूचना अधिकारी के पास विचाराधीन है।"
        : "Application is currently with the assigned Public Information Officer.";

  const mainContent = (
    <div className="flex-1 min-w-0 px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl max-w-6xl mx-auto w-full flex flex-col gap-gutter-lg md:gap-section">
      <header className="flex flex-col gap-gutter-md md:border-b md:border-light-outline-variant md:dark:border-dark-outline-variant md:pb-gutter-lg">
        <div className="hidden md:flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isHi ? "सार्वजनिक स्थिति खोज" : "Public status lookup"}
          </span>
          <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isHi ? "संदर्भ संख्या से ट्रैक करें" : "Track by reference number"}
          </h1>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void lookup(refInput);
          }}
          className="flex flex-col gap-gutter-xs max-w-2xl"
          role="search"
        >
          <label className="flex flex-col gap-gutter-xs">
            <span className="md:hidden font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "RTI संदर्भ संख्या ट्रैक करें" : "Track RTI reference number"}
            </span>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-gutter-xs md:gap-gutter-md">
              <div className="relative flex-1 min-w-[200px] flex items-center">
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
                  aria-label="RTI reference number"
                  className="min-h-[44px] w-full pl-10 pr-gutter-sm py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-mono text-mono-md tabular-nums focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="motion-btn motion-btn-primary min-h-[44px] px-gutter-md md:px-gutter-xl bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm shrink-0 hover:opacity-90 disabled:opacity-60"
              >
                <span className="md:hidden">{loading ? "..." : isHi ? "जाँचें" : "Check"}</span>
                <span className="hidden md:inline">{loading ? (isHi ? "खोज रहे हैं..." : "Looking up...") : (isHi ? "आवेदन खोजें" : "Look up case")}</span>
              </button>
            </div>
          </label>
          <InlineErrorBanner message={error} onRetry={() => lookup(refInput)} />
        </form>
      </header>

      {loading ? (
        <TrackResultSkeleton />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <article className="motion-card lg:col-span-8 bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-1 self-start px-gutter-sm py-0.5 bg-acid-lime text-on-acid-lime font-label text-label-sm rounded-sm whitespace-nowrap shrink-0">
                  <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">
                    schedule
                  </span>
                  <span>{statusLabel(record.status, lang)}</span>
                </span>
                <p className="font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-dark-primary">
                  {record.reference}
                </p>
                <CopyButton
                  value={record.reference}
                  label={isHi ? "कॉपी करें" : "Copy"}
                  copiedLabel={isHi ? "कॉपी हुआ" : "Copied"}
                />
              </div>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                {lang === "hi" && record.isSample
                  ? "स्टेशन रोड मरम्मत के बिल और भुगतान विवरण"
                  : record.subject}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <span className="font-display text-display-md-mobile md:text-display-md tabular-nums text-light-on-surface dark:text-dark-on-surface leading-none">
                <AnimatedCounter value={timing.remainingDays} />
              </span>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isHi ? "दिन शेष" : "days left"}
              </p>
            </div>
          </div>

          <CaseLine app={record} />

          <div className="p-gutter-md md:p-gutter-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex flex-col gap-gutter-xs">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi ? "अधिकारी जवाब स्थिति" : "Officer response status"}
            </p>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
              {statusText}
            </p>
          </div>

          <dl className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isHi ? "लोक प्राधिकरण" : "Public Authority"}
              </dt>
              <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right">
                {record.department}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isHi ? "अंतिम तिथि" : "Due date"}
              </dt>
              <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right">
                {formatDateLocale(timing.due, lang)}
              </dd>
            </div>
          </dl>
        </article>

        <aside className="lg:col-span-4 flex flex-col gap-gutter-md" aria-label="Next step">
          <div className="bg-coral border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined shrink-0 text-on-coral" aria-hidden="true">
                gavel
              </span>
              <h2 className="font-headline text-headline-sm text-on-coral">
                {isHi ? "आपका अगला कदम" : "Your next step"}
              </h2>
            </div>
            <p className="font-body text-body-md text-on-coral text-pretty">
              {isHi
                ? "अपने खाते में साइन इन करके निजी केस विवरण और आवेदन अपडेट देखें।"
                : "Sign in to view private case details and application updates."}
            </p>
            {user ? (
              <Link
                href="/dashboard/citizen?view=list"
                className="inline-flex items-center justify-center min-h-[44px] px-gutter-md py-gutter-sm bg-light-outline text-light-surface font-label text-label-lg rounded-sm self-start"
              >
                {isHi ? "पूरे आवेदन देखें" : "Open my cases"}
              </Link>
            ) : user === null ? (
              <AuthModalTrigger
                mode="login"
                className="inline-flex items-center justify-center min-h-[44px] px-gutter-md py-gutter-sm bg-light-outline text-light-surface font-label text-label-lg rounded-sm self-start"
              >
                <span>{isHi ? "अलर्ट के लिए साइन इन करें" : "Sign in for alerts"}</span>
              </AuthModalTrigger>
            ) : <span role="status" className="text-sm text-on-coral">{isHi ? "खाता जाँचा जा रहा है…" : "Checking your account…"}</span>}
          </div>
        </aside>
      </div>
      )}
    </div>
  );

  if (user) {
    return <WorkspaceShell user={user}>{mainContent}</WorkspaceShell>;
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body">
      <header className="w-full max-w-6xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-sm md:py-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
        <Link
          href="/"
          className="flex items-center gap-gutter-xs sm:gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 bg-electric-cobalt text-on-electric-cobalt font-display text-headline-sm rounded-sm">
            R
          </span>
          <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
            RTI One
          </span>
        </Link>

        <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            className="inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
          >
            <span className="sr-only">Switch language: </span>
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

      <main className="flex-1 flex flex-col">{mainContent}</main>

      <footer className="w-full max-w-6xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm">
        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {record.isSample
            ? isHi ? "नमूना नागरिक अभिलेख · RTI One" : "Sample civic record · RTI One"
            : isHi ? "RTI One ट्रैकिंग" : "RTI One Tracking"}
        </p>
        <Link
          href="/"
          className="font-label text-label-sm text-electric-cobalt dark:text-dark-primary hover:underline min-h-[44px] inline-flex items-center"
        >
          {isHi ? "होम" : "Home"}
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
