import "./globals.css";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { LanguageProvider, LanguageToggle, NavText } from "@/components/language-switcher";

export const metadata = {
  title: "RTI One | Simulated RTI Portal",
  description: "Simulated right-to-information workspace aligned with the RTI Act, 2005",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3.5 sm:px-5">
              <a href="/" className="flex shrink-0 items-center gap-2 font-bold tracking-tight text-navy">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-700 text-white shadow-lg shadow-emerald-900/15 sm:h-10 sm:w-10">
                  <ShieldCheck size={20} />
                </span>
                <span className="text-base sm:text-lg">
                  RTI <span className="text-emerald-700">One</span>
                </span>
              </a>
              <nav aria-label="Main navigation" className="flex items-center gap-2 text-xs font-semibold sm:gap-5 sm:text-sm">
                <a className="hidden text-slate-600 transition hover:text-emerald-700 sm:block" href="/track">
                  <NavText k="navTrack" />
                </a>
                <a className="hidden text-slate-600 transition hover:text-emerald-700 md:block" href="/#how-it-works">
                  <NavText k="navHow" />
                </a>
                <LanguageToggle />
                <a className="text-slate-700 transition hover:text-emerald-700" href="/login">
                  <NavText k="navSignIn" />
                </a>
                <a className="btn-primary !rounded-lg !px-3 !py-2 sm:!px-4" href="/register">
                  <NavText k="navGetStarted" /> <ArrowUpRight size={15} />
                </a>
              </nav>
            </div>
          </header>
          {children}
          <footer className="mt-10 border-t border-slate-800 bg-slate-950 px-5 py-9 text-slate-300">
            <div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <a href="/" className="flex items-center gap-2 font-semibold text-white">
                <ShieldCheck className="text-emerald-400" size={19} /> RTI One
              </a>
              <p className="max-w-xl text-sm leading-6 text-slate-400">
                <NavText k="footerNote" />
              </p>
              <a href="/track" className="text-sm font-semibold text-emerald-300 transition hover:text-emerald-200">
                <NavText k="navTrack" /> →
              </a>
            </div>
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
