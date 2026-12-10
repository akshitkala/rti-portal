"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Home, RefreshCw, Search } from "lucide-react";
import { useLang } from "@/components/language-switcher";

export function ErrorStateView({
  code = "500",
  badge,
  title,
  description,
  onRetry,
  homeHref = "/",
  homeLabel,
  showBack = true,
  showTrackLink = false,
}) {
  const router = useRouter();
  const { lang } = useLang();
  const isHi = lang === "hi";
  const resolvedBadge = badge ?? (isHi ? "सिस्टम सूचना" : "System notice");
  const resolvedTitle = title ?? (isHi ? "कुछ गलत हो गया" : "Something went wrong");
  const resolvedDescription =
    description ??
    (isHi
      ? "हम अभी आपका अनुरोध पूरा नहीं कर सके। कोई डेटा नष्ट नहीं हुआ है—कृपया पुनः प्रयास करें या सुरक्षित पृष्ठ पर लौटें।"
      : "We could not complete your request right now. No data was lost—please try again or return to a safe page.");
  const resolvedHomeLabel = homeLabel ?? (isHi ? "होम पर जाएं" : "Go Home");

  return (
    <main className="min-h-[75vh] bg-light-surface dark:bg-dark-surface flex items-center justify-center px-gutter-md py-gutter-xl">
      <section
        aria-labelledby="error-state-title"
        className="w-full max-w-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="inline-flex items-center gap-1.5 px-gutter-sm py-1 bg-coral text-on-coral font-label text-label-sm rounded-sm">
            <AlertTriangle size={14} aria-hidden="true" />
            <span>{resolvedBadge}</span>
          </span>
          <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            HTTP {code}
          </span>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="error-state-title"
            className="font-display text-display-md-mobile md:text-display-md text-light-on-surface dark:text-dark-on-surface text-balance"
          >
            {resolvedTitle}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            {resolvedDescription}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
          {typeof onRetry === "function" && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>{isHi ? "पुनः प्रयास करें" : "Try Again"}</span>
            </button>
          )}

          <Link
            href={homeHref}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-gutter-lg py-gutter-sm font-label text-label-lg rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt ${
              typeof onRetry === "function"
                ? "border-2 border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                : "bg-electric-cobalt text-on-electric-cobalt hover:opacity-90"
            }`}
          >
            <Home size={16} aria-hidden="true" />
            <span>{resolvedHomeLabel}</span>
          </Link>

          {showBack && (
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-gutter-md py-gutter-sm border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md rounded-sm hover:border-light-outline dark:hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>{isHi ? "वापस जाएं" : "Go Back"}</span>
            </button>
          )}

          {showTrackLink && (
            <Link
              href="/track"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-gutter-md py-gutter-sm border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md rounded-sm hover:border-light-outline dark:hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
            >
              <Search size={16} aria-hidden="true" />
              <span>{isHi ? "RTI ट्रैक करें" : "Track an RTI"}</span>
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}

export function InlineErrorBanner({ message, onRetry, retryLabel, className = "" }) {
  const { lang } = useLang();
  const isHi = lang === "hi";
  if (!message) return null;
  const resolvedRetryLabel = retryLabel ?? (isHi ? "पुनः प्रयास" : "Retry");
  return (
    <div
      role="alert"
      className={`motion-banner flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm bg-coral text-on-coral border border-light-outline-variant dark:border-dark-outline-variant rounded-sm ${className}`}
    >
      <div className="flex items-center gap-gutter-sm min-w-0">
        <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
        <p className="font-label text-label-md">{message}</p>
      </div>
      {typeof onRetry === "function" && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-gutter-md py-1 bg-light-surface-container-low text-light-on-surface border border-light-outline rounded-sm font-label text-label-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt shrink-0"
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>{resolvedRetryLabel}</span>
        </button>
      )}
    </div>
  );
}
