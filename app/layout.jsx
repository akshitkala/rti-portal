import "./globals.css";
import { ShieldCheck } from "lucide-react";
import { LanguageProvider, LanguageToggle, NavText } from "@/components/language-switcher";
import { AuthModalProvider, HeaderAuthNav } from "@/components/auth-modal";
import { PublicMobileMenu, ThemeToggle } from "@/components/theme-toggle";

export const metadata = {
  title: "RTI One | Simulated RTI Portal",
  description: "Simulated right-to-information workspace aligned with the RTI Act, 2005",
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("rti_theme");var t=(s==="light"||s==="dark")?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-type="software" suppressHydrationWarning>
      <head>
        <meta name="page-type" content="software" />
        <meta name="site-kind" content="software" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <LanguageProvider>
          <AuthModalProvider>
            <header className="rti-header">
              <div className="rti-container flex items-center justify-between gap-2 py-3">
                <a
                  href="/"
                  className="flex min-h-[44px] shrink-0 items-center gap-2 font-bold tracking-tight"
                  style={{ color: "var(--rti-color-ink)" }}
                >
                  <span
                    className="grid h-9 w-9 place-items-center rounded-[var(--rti-radius-md)] sm:h-10 sm:w-10"
                    style={{
                      backgroundColor: "var(--rti-color-brand)",
                      color: "var(--rti-color-brand-ink)",
                    }}
                  >
                    <ShieldCheck size={20} aria-hidden="true" />
                  </span>
                  <span className="text-base sm:text-lg">
                    RTI <span style={{ color: "var(--rti-color-brand)" }}>One</span>
                  </span>
                </a>
                <nav
                  aria-label="Main navigation"
                  className="flex items-center gap-2 text-xs font-semibold sm:gap-4 sm:text-sm"
                >
                  <a
                    className="hidden min-h-[44px] items-center px-1 transition hover:opacity-80 sm:inline-flex"
                    style={{ color: "var(--rti-color-ink-muted)" }}
                    href="/track"
                  >
                    <NavText k="navTrack" />
                  </a>
                  <a
                    className="hidden min-h-[44px] items-center px-1 transition hover:opacity-80 md:inline-flex"
                    style={{ color: "var(--rti-color-ink-muted)" }}
                    href="/#how-it-works"
                  >
                    <NavText k="navHow" />
                  </a>
                  <a
                    className="hidden min-h-[44px] items-center px-1 transition hover:opacity-80 lg:inline-flex"
                    style={{ color: "var(--rti-color-ink-muted)" }}
                    href="/#faq"
                  >
                    <NavText k="navFaq" />
                  </a>
                  <LanguageToggle />
                  <ThemeToggle />
                  <div className="hidden items-center gap-3 sm:flex">
                    <HeaderAuthNav />
                  </div>
                  <PublicMobileMenu />
                </nav>
              </div>
            </header>
            {children}
            <footer className="rti-footer py-10">
              <div className="rti-container flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <a
                  href="/"
                  className="flex min-h-[44px] items-center gap-2 font-bold"
                  style={{ color: "var(--rti-color-ink)" }}
                >
                  <ShieldCheck style={{ color: "var(--rti-color-brand)" }} size={19} aria-hidden="true" /> RTI One
                </a>
                <p
                  className="max-w-xl text-sm leading-6"
                  style={{ color: "var(--rti-color-ink-muted)" }}
                >
                  <NavText k="footerNote" />
                </p>
                <a
                  href="/track"
                  className="inline-flex min-h-[44px] items-center text-sm font-semibold transition hover:underline"
                  style={{ color: "var(--rti-color-brand)" }}
                >
                  <NavText k="navTrack" /> →
                </a>
              </div>
            </footer>
          </AuthModalProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
