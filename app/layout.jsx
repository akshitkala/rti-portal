import "./globals.css";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { LanguageProvider, LanguageToggle, NavText } from "@/components/language-switcher";
import { AuthModalProvider } from "@/components/auth-modal";
import { PublicMobileMenu, ThemeToggle } from "@/components/theme-toggle";
import { PublicHeaderActions } from "@/components/public-header-actions";

export const metadata = {
  title: "RTI One | Practice portal",
  description: "Learn to write, submit, and follow a Right to Information request in a practice portal.",
};
const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("rti_theme");var t=(s==="light"||s==="dark")?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({ children }) {
  return <html lang="en" data-type="software" suppressHydrationWarning><head><meta name="page-type" content="software"/><meta name="site-kind" content="software"/><script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} /></head><body>
    <LanguageProvider><AuthModalProvider>
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-xl"><div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <Link href="/" aria-label="RTI One home" className="flex min-h-11 shrink-0 items-center gap-2 font-bold tracking-tight"><span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground"><ShieldCheck size={19}/></span><span>RTI <span className="text-primary">One</span></span></Link>
        <nav aria-label="Main navigation" className="flex items-center gap-2 text-sm font-medium sm:gap-4">
          <Link href="/#how-it-works" className="hidden min-h-11 items-center px-2 text-muted-foreground hover:text-primary md:inline-flex"><NavText k="navGuide"/></Link>
          <Link href="/#faq" className="hidden min-h-11 items-center px-2 text-muted-foreground hover:text-primary md:inline-flex"><NavText k="navFaq"/></Link>
          <LanguageToggle/><ThemeToggle/><PublicHeaderActions/><PublicMobileMenu/>
        </nav>
      </div></header>
      {children}
      <footer className="border-t border-border bg-card py-8"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-8"><Link href="/" className="font-semibold">RTI <span className="text-primary">One</span></Link><p className="max-w-2xl text-muted-foreground"><NavText k="footerNote"/></p><Link href="/privacy" className="font-medium text-primary hover:underline"><NavText k="privacyTitle"/></Link></div></footer>
    </AuthModalProvider></LanguageProvider>
  </body></html>;
}
