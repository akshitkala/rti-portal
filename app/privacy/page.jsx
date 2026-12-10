"use client";

import { ArrowLeft, Database, FileText, Mail, Shield, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { useLang } from "@/components/language-switcher";
import { Card } from "@/components/ui/card";
import { BackToTop, Reveal, RevealStagger, ScrollProgress } from "@/components/motion/primitives";

const sections = [["privacyAccountTitle", "privacyAccountBody", UserRound], ["privacyRequestTitle", "privacyRequestBody", FileText], ["privacyFilesTitle", "privacyFilesBody", Database], ["privacyAiTitle", "privacyAiBody", Sparkles], ["privacyEmailTitle", "privacyEmailBody", Mail], ["privacySessionTitle", "privacySessionBody", Shield]];
export default function PrivacyPage() {
  const { t } = useLang();
  return <main className="mx-auto max-w-5xl px-5 py-14 sm:px-8 lg:py-20"><ScrollProgress /><BackToTop /><Link href="/" className="motion-link inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft size={16} />{t("privacyBack")}</Link><Reveal as="header" className="mt-8 max-w-3xl"><p className="text-sm font-medium text-primary">RTI One</p><h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{t("privacyTitle")}</h1><p className="mt-4 text-lg leading-8 text-muted-foreground">{t("privacyIntro")}</p></Reveal><RevealStagger className="mt-10 grid gap-4 md:grid-cols-2 items-start">{sections.map(([title, body, Icon]) => <Card key={title} interactive className="p-6"><span className="grid size-10 place-items-center rounded-sm bg-primary/10 text-primary"><Icon size={19} /></span><h2 className="mt-4 text-lg font-semibold">{t(title)}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{t(body)}</p></Card>)}</RevealStagger><Reveal className="mt-4"><Card interactive className="border-accent bg-accent p-6 text-accent-foreground"><h2 className="font-semibold">{t("privacyUnknownTitle")}</h2><p className="mt-2 text-sm leading-6">{t("privacyUnknownBody")}</p></Card></Reveal></main>;
}
