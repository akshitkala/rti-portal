"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useLang } from "@/components/language-switcher";
import { useAuthSession } from "@/components/auth-modal";

const menus = {
  citizen: {
    product: { en: "Citizen Portal", hi: "नागरिक पोर्टल" },
    links: [
      { label: { en: "Overview", hi: "अवलोकन" }, href: "/dashboard/citizen", icon: "dashboard", match: (p, q) => p === "/dashboard/citizen" && (!q || q === "journey" || q === "overview") },
      { label: { en: "All requests", hi: "सभी अनुरोध" }, href: "/dashboard/citizen?view=list", icon: "folder_open", match: (p, q) => p === "/dashboard/citizen" && q === "list" },
      { label: { en: "Appeals", hi: "अपीलें" }, href: "/dashboard/citizen?view=appeals", icon: "gavel", match: (p, q) => p === "/dashboard/citizen" && q === "appeals" },
      { label: { en: "Track by number", hi: "संख्या से ट्रैक करें" }, href: "/track", icon: "tag", match: (p) => p === "/track" },
      { label: { en: "Documents", hi: "दस्तावेज़" }, href: "/dashboard/citizen?view=documents", icon: "description", match: (p, q) => p === "/dashboard/citizen" && q === "documents" },
    ],
  },
  officer: {
    product: { en: "Officer Desk", hi: "अधिकारी डेस्क" },
    links: [
      { label: { en: "My queue", hi: "मेरी कतार" }, href: "/dashboard/officer", icon: "assignment", match: (p, q) => p === "/dashboard/officer" && (!q || q === "queue") },
      { label: { en: "Urgent", hi: "अत्यावश्यक" }, href: "/dashboard/officer?scope=urgent", icon: "warning", match: (p, q) => p === "/dashboard/officer" && q === "urgent" },
      { label: { en: "Paused", hi: "विराम पर" }, href: "/dashboard/officer?scope=paused", icon: "pause_circle", match: (p, q) => p === "/dashboard/officer" && q === "paused" },
      { label: { en: "Transferred", hi: "स्थानांतरित" }, href: "/dashboard/officer?scope=transferred", icon: "swap_horiz", match: (p, q) => p === "/dashboard/officer" && q === "transferred" },
      { label: { en: "Closed", hi: "बंद" }, href: "/dashboard/officer?scope=closed", icon: "check_circle", match: (p, q) => p === "/dashboard/officer" && q === "closed" },
    ],
  },
  faa: {
    product: { en: "Appeal Bench", hi: "अपीलीय पीठ" },
    links: [
      { label: { en: "Active docket", hi: "सक्रिय सूची" }, href: "/dashboard/faa", icon: "gavel", match: (p, q) => p === "/dashboard/faa" && (!q || q === "docket") },
      { label: { en: "Hearings", hi: "सुनवाई" }, href: "/dashboard/faa?view=hearings", icon: "event", match: (p, q) => p === "/dashboard/faa" && q === "hearings" },
      { label: { en: "Issued orders", hi: "जारी आदेश" }, href: "/dashboard/faa?view=orders", icon: "description", match: (p, q) => p === "/dashboard/faa" && q === "orders" },
    ],
  },
  admin: {
    product: { en: "Admin Centre", hi: "प्रशासन केंद्र" },
    links: [
      { label: { en: "Overview", hi: "अवलोकन" }, href: "/dashboard/admin", icon: "dashboard", match: (p) => p === "/dashboard/admin" },
      { label: { en: "Assignments", hi: "आवंटन" }, href: "/dashboard/admin#assignments", icon: "assignment_ind", match: () => false },
      { label: { en: "Staff", hi: "कर्मचारी" }, href: "/dashboard/admin#staff", icon: "group", match: () => false },
      { label: { en: "Authorities", hi: "प्राधिकरण" }, href: "/dashboard/admin/authorities", icon: "account_balance", match: (p) => p.startsWith("/dashboard/admin/authorities") },
    ],
  },
};

export function WorkspaceShell(props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-light-surface dark:bg-dark-surface">{props.children}</div>}>
      <WorkspaceShellInner {...props} />
    </Suspense>
  );
}

function WorkspaceShellInner({ user, children, transferProgress }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { lang, setLang } = useLang();
  const { signOut } = useAuthSession();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark") || document.documentElement.dataset.theme === "dark");
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    if (!drawerOpen) return undefined;

    const desktop = window.matchMedia("(min-width: 1024px)");
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    const closeOnDesktop = () => {
      if (desktop.matches) setDrawerOpen(false);
    };

    if (!desktop.matches) document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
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

  const isHi = lang === "hi";
  const role = user?.role in menus ? user.role : "citizen";
  const menu = menus[role];
  const productLabel = isHi ? menu.product.hi : menu.product.en;
  const name = user?.name || (isHi ? "खाता" : "Account");
  const subtitle =
    role === "citizen"
      ? isHi ? "नागरिक" : "Citizen"
      : role === "officer"
      ? user?.department ? `PIO · ${user.department}` : "PIO"
      : role === "faa"
      ? isHi ? "प्रथम अपीलीय प्राधिकारी" : "First Appellate Authority"
      : isHi ? "प्रशासक" : "Administrator";
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "A";

  const activeParam = searchParams?.get("view") || searchParams?.get("scope") || "";

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-b-2 border-light-outline dark:border-dark-outline">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={isHi ? "नेविगेशन मेनू खोलें" : "Open navigation menu"}
            aria-controls="workspace-navigation"
            aria-expanded={drawerOpen}
            className="motion-btn lg:hidden inline-flex items-center justify-center w-11 h-11 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
          >
            <span className="material-symbols-outlined" aria-hidden="true">menu</span>
          </button>
          <Link href="/" className="flex items-center gap-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm px-1">
            <span className="inline-flex items-center justify-center w-8 h-8 bg-electric-cobalt text-on-electric-cobalt font-display text-headline-sm rounded-sm">R</span>
            <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">RTI One</span>
          </Link>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-30 bg-light-outline/60 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Persistent Left Sidebar (260px on desktop, slide-over drawer on mobile) */}
      <aside
        id="workspace-navigation"
        aria-label={`${productLabel} ${isHi ? "नेविगेशन" : "navigation"}`}
        className={`fixed inset-y-0 left-0 z-40 w-[260px] shrink-0 h-screen overflow-y-auto bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between p-gutter-lg lg:translate-x-0 lg:!sticky lg:top-0 lg:left-auto transition-transform duration-surface-enter ease-surface-enter ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col gap-gutter-lg">
          {/* Brand Header */}
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm">
              <span className="inline-flex items-center justify-center w-9 h-9 bg-electric-cobalt text-on-electric-cobalt font-display text-headline-sm rounded-sm">R</span>
              <div className="flex flex-col">
                <span className="font-headline text-headline-sm leading-none text-light-on-surface dark:text-dark-on-surface">RTI One</span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{productLabel}</span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label={isHi ? "नेविगेशन मेनू बंद करें" : "Close navigation menu"}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-light-on-surface dark:text-dark-on-surface rounded-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
          </div>

          {role === "citizen" && (
            <Link
              href="/dashboard/citizen?view=new"
              onClick={() => setDrawerOpen(false)}
              className="motion-btn motion-btn-primary inline-flex items-center justify-center gap-gutter-sm min-h-[44px] w-full px-gutter-md py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-outline dark:focus-visible:ring-dark-outline focus-visible:ring-offset-2"
            >
              <span className="material-symbols-outlined" aria-hidden="true">add</span>
              <span>{isHi ? "नया अनुरोध" : "New request"}</span>
            </Link>
          )}

          {/* Navigation Links */}
          <nav className="flex flex-col gap-gutter-xs" aria-label="Primary">
            {menu.links.map((item) => {
              const isActive = item.match(pathname, activeParam);
              const itemLabel = isHi ? item.label.hi : item.label.en;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(event) => {
                    setDrawerOpen(false);
                    if (
                      role !== "citizen" ||
                      event.defaultPrevented ||
                      event.button !== 0 ||
                      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
                    ) return;

                    const destination = new URL(item.href, window.location.href);
                    if (destination.pathname !== pathname) return;

                    event.preventDefault();
                    window.history.pushState(null, "", `${destination.pathname}${destination.search}${destination.hash}`);
                  }}
                  className={
                    isActive
                      ? "flex items-center justify-between min-h-[44px] px-gutter-md py-gutter-sm rounded-sm bg-cobalt-tint dark:bg-dark-surface-container-high text-on-cobalt-tint dark:text-dark-on-surface border-l-4 border-electric-cobalt font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
                      : "flex items-center justify-between min-h-[44px] px-gutter-md py-gutter-sm rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt transition-colors duration-state-change"
                  }
                >
                  <span className="flex items-center gap-gutter-sm">
                    <span className="material-symbols-outlined" aria-hidden="true">{item.icon}</span>
                    <span>{itemLabel}</span>
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Controls: Identity, Language, Theme, Sign Out */}
        <div className="flex flex-col gap-gutter-sm pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs">
            <div className="w-9 h-9 rounded-sm bg-acid-lime text-on-acid-lime border border-light-outline flex items-center justify-center font-headline text-headline-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">{name}</p>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{subtitle}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-xs">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="motion-btn inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-outline dark:hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
            >
              <span className="sr-only">Switch language: </span>
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">translate</span>
              <span>{lang === "hi" ? "हिन्दी / EN" : "EN / हिन्दी"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="motion-btn inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-outline dark:hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
              aria-label={isHi ? "थीम: बदलें" : "Theme: Toggle light or dark"}
            >
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                {isDark ? "light_mode" : "dark_mode"}
              </span>
              <span>{isDark ? (isHi ? "लाइट" : "Light") : (isHi ? "थीम" : "Theme")}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => signOut?.()}
            className="motion-btn inline-flex items-center justify-start gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-coral-tint hover:text-on-coral-tint font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt"
          >
            <span className="material-symbols-outlined" aria-hidden="true">logout</span>
            <span>{isHi ? "साइन आउट" : "Sign out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-gutter-md py-gutter-lg md:px-gutter-xl md:py-gutter-xl">
        {transferProgress && (
          <div className="motion-transfer-progress mb-gutter-lg rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-gutter-sm" role="status" aria-live="polite">
            <div className="mb-1 flex items-center justify-between gap-gutter-sm font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              <span className="truncate">{isHi ? (transferProgress.complete ? "अपलोड पूरा" : "फ़ाइल अपलोड हो रही है") : (transferProgress.complete ? "Upload complete" : "Uploading file")} · {transferProgress.filename}</span>
              {transferProgress.percent != null && <span className="tabular-nums">{transferProgress.percent}%</span>}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-light-outline-variant dark:bg-dark-outline-variant" role="progressbar" aria-label={isHi ? "फ़ाइल अपलोड प्रगति" : "File upload progress"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={transferProgress.percent ?? undefined}>
              <div className={`motion-progress-bar h-full origin-left rounded-full bg-electric-cobalt dark:bg-dark-primary ${transferProgress.percent == null ? "motion-transfer-indeterminate" : ""}`} style={transferProgress.percent == null ? undefined : { transform: `scaleX(${transferProgress.percent / 100})` }} />
            </div>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
