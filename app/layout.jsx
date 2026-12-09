import "./globals.css";
import { Anek_Devanagari, Mukta, JetBrains_Mono } from "next/font/google";
import { LanguageProvider } from "@/components/language-switcher";
import { AuthModalProvider } from "@/components/auth-modal";
import { SiteChrome } from "@/components/site-chrome";
import { MotionProvider } from "@/components/motion-provider";

const anekDevanagari = Anek_Devanagari({
  subsets: ["latin", "devanagari"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const mukta = Mukta({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  title: "RTI One | Right to Information Portal",
  description: "Write, submit, and track Right to Information requests, deadlines, and appeals in one workspace.",
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("rti_theme");var t=(s==="light"||s==="dark")?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;document.documentElement.classList.toggle("dark",t==="dark");document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-type="software"
      className={`${anekDevanagari.variable} ${mukta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="page-type" content="software" />
        <meta name="site-kind" content="software" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased selection:bg-acid-lime selection:text-on-acid-lime">
        <LanguageProvider>
          <AuthModalProvider>
            <MotionProvider><SiteChrome>{children}</SiteChrome></MotionProvider>
          </AuthModalProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
