"use client";

import { ArrowLeft, Database, FileText, Mail, Shield, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { useLang } from "@/components/language-switcher";
import { Card } from "@/components/ui/card";

const sections = [["privacyAccountTitle", "privacyAccountBody", UserRound], ["privacyRequestTitle", "privacyRequestBody", FileText], ["privacyFilesTitle", "privacyFilesBody", Database], ["privacyAiTitle", "privacyAiBody", Sparkles], ["privacyEmailTitle", "privacyEmailBody", Mail], ["privacySessionTitle", "privacySessionBody", Shield]];
export default function PrivacyPage() {
  const { t } = useLang();
  return <main className="mx-auto max-w-5xl px-5 py-14 sm:px-8 lg:py-20"><Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft size={16} />{t("privacyBack")}</Link><header className="mt-8 max-w-3xl"><p className="text-sm font-medium text-primary">RTI One</p><h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{t("privacyTitle")}</h1><p className="mt-4 text-lg leading-8 text-muted-foreground">{t("privacyIntro")}</p></header><div className="mt-10 grid gap-4 md:grid-cols-2">{sections.map(([title, body, Icon]) => <Card key={title} className="rounded-2xl p-6"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon size={19} /></span><h2 className="mt-4 text-lg font-semibold">{t(title)}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{t(body)}</p></Card>)}</div><Card className="mt-4 rounded-2xl border-accent bg-accent p-6 text-accent-foreground"><h2 className="font-semibold">{t("privacyUnknownTitle")}</h2><p className="mt-2 text-sm leading-6">{t("privacyUnknownBody")}</p></Card></main>;
}
