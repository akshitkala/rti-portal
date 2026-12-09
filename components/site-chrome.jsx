"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { LanguageToggle, NavText } from "@/components/language-switcher";
import { PublicMobileMenu, ThemeToggle } from "@/components/theme-toggle";
import { PublicHeaderActions } from "@/components/public-header-actions";

export function SiteChrome({ children }) {
  const pathname = usePathname();
  const standalone = pathname === "/" || pathname.startsWith("/dashboard") || ["/login", "/register", "/track"].includes(pathname);
  if (standalone) return children;

  return <>
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" aria-label="RTI One home" className="site-brand">
          <Image src="/brand/rti-one-mark.svg" width={36} height={36} alt="" aria-hidden="true" />
          <span>RTI <b>One</b></span>
        </Link>
        <nav aria-label="Main navigation" className="site-nav">
          <Link href="/dashboard" className="hidden sm:inline-flex"><NavText k="navTrack" /></Link>
          <Link href="/#how-it-works" className="hidden sm:inline-flex"><NavText k="navHow" /></Link>
          <Link href="/#faq" className="hidden sm:inline-flex"><NavText k="navFaq" /></Link>
          <LanguageToggle /><ThemeToggle /><PublicHeaderActions /><PublicMobileMenu />
        </nav>
      </div>
    </header>
    {children}
    <footer className="site-footer">
      <div><Link href="/" className="font-semibold">RTI <b>One</b></Link><p><NavText k="footerNote" /></p><Link href="/privacy">Privacy</Link></div>
    </footer>
  </>;
}
