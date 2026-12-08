"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useLang } from "@/components/language-switcher";
import { HeaderAuthNav } from "@/components/auth-modal";

export function ThemeToggle({ compact = false }) {
  const { t } = useLang();
  const [theme, setTheme] = useState("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current = document.documentElement.dataset.theme === "dark" || document.documentElement.classList.contains("dark") ? "dark" : "light";
    setTheme(current);
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.style.colorScheme = next;
    try {
      window.localStorage.setItem("rti_theme", next);
    } catch {}
  };

  const isDark = mounted && theme === "dark";
  const label = isDark ? t("themeToggleToLight") : t("themeToggleToDark");

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={label}
      title={label}
      className={compact
        ? "inline-flex items-center justify-center w-11 h-11 bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm hover:border-light-outline dark:hover:border-dark-outline transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
        : "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-2.5 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface transition hover:border-electric-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
      }
    >
      {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
      {!compact && <span className="hidden lg:inline">{isDark ? t("themeLight") : t("themeDark")}</span>}
    </button>
  );
}

export function PublicMobileMenu() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="sm:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="public-mobile-drawer"
        aria-label={open ? t("navMenuClose") : t("navMenuOpen")}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--rti-radius-md)] border border-[var(--rti-color-border)] bg-[var(--rti-color-surface)] text-[var(--rti-color-ink)] transition hover:border-[var(--rti-color-brand)] hover:bg-[var(--rti-color-brand-soft)]"
      >
        {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>

      {open && (
        <div
          id="public-mobile-drawer"
          className="fixed inset-x-0 top-[69px] z-[var(--rti-z-overlay)] border-b border-[var(--rti-color-border)] bg-[var(--rti-color-surface)] p-5 shadow-[var(--rti-shadow-raised)]"
        >
          <nav aria-label={t("navMobileLabel")} className="flex flex-col gap-2">
            <Link href="/dashboard" onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-base font-semibold text-foreground hover:bg-muted">{t("navTrack")}</Link>
            <Link
              href="/#how-it-works"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-xl px-3 text-base font-semibold text-foreground hover:bg-muted"
            >
              {t("navGuide")}
            </Link>
            <Link
              href="/#faq"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-xl px-3 text-base font-semibold text-foreground hover:bg-muted"
            >
              {t("navFaq")}
            </Link>
            <Link href="/privacy" onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-base font-semibold text-foreground hover:bg-muted">{t("privacyTitle")}</Link>
            <div
              className="mt-2 flex flex-wrap items-center gap-3 border-t border-[var(--rti-color-border)] pt-4"
              onClick={() => setOpen(false)}
            >
              <HeaderAuthNav />
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
