"use client";

import Link from "next/link";
import { LayoutDashboard, LogOut } from "lucide-react";
import { AuthModalTrigger, roleDashboardPath, useAuthSession } from "@/components/auth-modal";
import { useLang } from "@/components/language-switcher";

export function PublicHeaderActions() {
  const { user, signOut } = useAuthSession();
  const { t } = useLang();
  return <div className="hidden items-center gap-3 sm:flex">
    {!user && <AuthModalTrigger mode="login" className="inline-flex min-h-11 items-center px-2 font-semibold text-muted-foreground hover:text-foreground">{t("navSignIn")}</AuthModalTrigger>}
    {user ? (
      <>
        <Link href={roleDashboardPath(user.role)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground transition hover:-translate-y-px">
          <LayoutDashboard size={15} aria-hidden="true" />
          {t("dashboardNav")}
        </Link>
        <button
          type="button"
          onClick={() => signOut?.()}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 font-semibold text-foreground transition hover:border-primary hover:bg-muted"
        >
          <LogOut size={15} aria-hidden="true" />
          {t("signOut")}
        </button>
      </>
    ) : (
      <AuthModalTrigger mode="register" returnTo="/dashboard/citizen?view=new" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground transition hover:-translate-y-px">{t("lpHeroStart")}</AuthModalTrigger>
    )}
  </div>;
}
