import "./globals.css";
import { LanguageProvider } from "@/components/language-switcher";
import { AuthModalProvider } from "@/components/auth-modal";
import { SiteChrome } from "@/components/site-chrome";

export const metadata = {
  title: "RTI One | Practice portal",
  description: "Learn to write, submit, and follow a Right to Information request in a practice portal.",
};
const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("rti_theme");var t=(s==="light"||s==="dark")?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;document.documentElement.classList.toggle("dark",t==="dark");document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({ children }) {
  return <html lang="en" data-type="software" suppressHydrationWarning><head><meta name="page-type" content="software"/><meta name="site-kind" content="software"/><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/><link href="https://fonts.googleapis.com/css2?family=Anek+Devanagari:wght@600;700;800&family=Mukta:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet"/><link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block" rel="stylesheet"/><script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} /></head><body className="bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased selection:bg-acid-lime selection:text-on-acid-lime">
    <LanguageProvider><AuthModalProvider><SiteChrome>{children}</SiteChrome></AuthModalProvider></LanguageProvider>
  </body></html>;
}
