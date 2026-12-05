"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Clock3, FileText, Info, Pause, Play } from "lucide-react";
import { AuthModalTrigger, roleDashboardPath, useAuthSession } from "@/components/auth-modal";
import { useLang } from "@/components/language-switcher";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SectionReveal } from "@/components/landing/section-reveal";
import { DEMO_CASE } from "@/lib/demo-case";

const ease = [0.22, 1, 0.36, 1];

export default function Home() {
  const { t } = useLang();
  const { user } = useAuthSession();
  const reduceMotion = useReducedMotion();
  const [motionPaused, setMotionPaused] = useState(false);
  const cta = user ? (
    <Button asChild size="lg"><a href={roleDashboardPath(user.role)}>{t("dashboardNav")} <ArrowRight /></a></Button>
  ) : (
    <AuthModalTrigger mode="register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-sm transition hover:-translate-y-px active:scale-[.98]">
      {t("lpHeroStart")} <ArrowRight size={18} />
    </AuthModalTrigger>
  );
  const faqs = [1, 2, 3, 4, 5].map((n) => [t(`lpFaq${n}Q`), t(`lpFaq${n}A`)]);
  const floatMotion = reduceMotion || motionPaused ? {} : { y: [0, -6, 0] };

  return (
    <main className="overflow-hidden bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 pt-3 sm:px-8">
        <div className="flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground shadow-sm">
            <Info size={15} className="text-primary" />{t("practiceBanner")}
          </span>
        </div>
      </div>

      <section className="relative isolate flex min-h-[min(780px,calc(100svh-88px))] items-center py-20 sm:py-24 lg:py-28">
        <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6, ease }} className="mx-auto max-w-4xl text-center">
            <h1 className="mx-auto mt-7 max-w-4xl text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[1.06] tracking-[-.045em]">{t("lpHeroHeadline")}</h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">{t("lpHeroSub")}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">{cta}<Button asChild size="lg" variant="outline"><a href="/dashboard">{t("lpHeroTrack")} <ArrowRight /></a></Button></div>
            <p className="mt-4 inline-flex items-center gap-2 text-sm text-muted-foreground"><Info size={15} />{t("lpHeroNote")}</p>
          </motion.div>

          <button type="button" onClick={() => setMotionPaused((v) => !v)} aria-label={motionPaused ? t("lpPlayMotion") : t("lpPauseMotion")} className="absolute right-5 top-3 z-20 inline-flex size-10 items-center justify-center rounded-full border border-border bg-card/90 text-muted-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" title={motionPaused ? t("lpPlayMotion") : t("lpPauseMotion")}>
            {motionPaused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <div className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 justify-between lg:flex">
            {[0, 1, 2, 3].map((i) => <motion.div key={i} animate={floatMotion} transition={{ duration: 6, repeat: reduceMotion || motionPaused ? 0 : Infinity, ease: "easeInOut", delay: i * .55 }} className={`w-60 ${i % 2 ? "mt-40" : "-mt-36"} ${i > 1 ? "ml-auto" : ""}`}>
              <StatusCard compact index={i} t={t} />
            </motion.div>)}
          </div>
          <div className="mx-auto mt-12 max-w-sm lg:hidden"><StatusCard index={1} t={t} /></div>
        </div>
      </section>

      <SectionReveal>
        <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-24">
          <SectionHeading eyebrow={t("lpWriteEyebrow")} title={t("lpWriteTitle")} intro={t("lpWriteIntro")} />
          <Card className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-[28px]">
            <div className="flex items-center justify-between border-b border-border px-6 py-4 sm:px-8"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><FileText size={19} /></span><div><p className="font-semibold">{t("lpWriteMockTitle")}</p><p className="text-xs text-muted-foreground">{DEMO_CASE.reference}</p></div></div><span className="rounded-xl bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{t("trackerSampleBadge")}</span></div>
            <CardContent className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[.8fr_1.2fr]">
              <div><label className="text-sm font-semibold">{t("lpWriteSubjectLabel")}</label><div className="mt-2 rounded-xl border border-border bg-background px-4 py-3 text-sm leading-6">{DEMO_CASE.subject}</div><p className="mt-3 flex gap-2 text-sm leading-6 text-muted-foreground"><Info size={16} className="mt-1 shrink-0 text-primary" />{t("lpWriteAiNote")}</p></div>
              <div className="grid gap-4 sm:grid-cols-2"><ExampleBox label={t("lpWriteBeforeLabel")} text={t("lpWriteBefore")} positive={false} /><ExampleBox label={t("lpWriteAfterLabel")} text={t("lpWriteAfter")} positive /></div>
            </CardContent>
          </Card>
        </section>
      </SectionReveal>

      <SectionReveal>
        <section className="bg-card/60 py-14 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <SectionHeading eyebrow={t("lpTrackEyebrow")} title={t("lpTrackTitle")} intro={t("lpTrackIntro")} />
            <Card className="mx-auto mt-10 max-w-4xl rounded-[28px] p-6 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5"><div><p className="font-mono text-sm text-muted-foreground">{DEMO_CASE.reference}</p><h3 className="mt-1 text-xl font-semibold">{DEMO_CASE.subject}</h3></div><span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary"><Clock3 size={15} />{t("lpHeroCardStatus")}</span></div>
              <div className="relative mt-7 pl-8"><motion.svg aria-hidden="true" className="absolute bottom-2 left-[11px] top-2 h-[calc(100%-1rem)] w-px overflow-visible" viewBox="0 0 1 100" preserveAspectRatio="none" initial={reduceMotion ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: .3 }} transition={{ duration: reduceMotion ? 0 : .5, ease }}><motion.path d="M.5 0V100" fill="none" stroke="currentColor" strokeWidth="1" className="text-primary" initial={reduceMotion ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, amount: .3 }} transition={{ duration: reduceMotion ? 0 : .8, ease }} /></motion.svg>
                {[t("lpTimelineReceived"), t("lpTimelineReview")].map((step, i) => <div key={step} className="relative pb-7 last:pb-0"><span className={`absolute -left-8 top-1 grid size-6 place-items-center rounded-full border-2 ${i === 0 ? "border-success bg-success text-success-foreground" : "border-primary bg-card text-primary"}`}>{i === 0 ? <Check size={13} /> : <span className="size-2 rounded-full bg-primary" />}</span><p className="font-semibold">{step}</p><p className="mt-1 text-sm text-muted-foreground">{i === 0 ? t("lpTimelineReceivedDate") : t("lpTimelineReviewDate")}</p></div>)}
              </div>
              <div className="mt-7 grid gap-3 border-t border-border pt-5 sm:grid-cols-2"><DeadlineNote title={t("lpNormalWindow")} /><DeadlineNote title={t("lpUrgentWindow")} /></div><p className="mt-4 text-sm text-muted-foreground">{t("lpTimelineNote")}</p>
            </Card>
          </div>
        </section>
      </SectionReveal>

      <SectionReveal>
        <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-24">
          <SectionHeading eyebrow={t("lpAppealEyebrow")} title={t("lpAppealTitle")} intro={t("lpAppealIntro")} />
          <div className="mx-auto mt-10 grid max-w-5xl gap-4 md:grid-cols-3">{[t("lpAppealStep1"), t("lpAppealStep2"), t("lpAppealStep3")].map((step, i) => <Card key={step} className="rounded-2xl p-6"><span className="font-mono text-sm font-bold text-primary">0{i + 1}</span><p className="mt-4 text-lg font-semibold leading-7">{step}</p></Card>)}</div>
          <p className="mx-auto mt-5 max-w-5xl text-sm text-muted-foreground">{t("lpAppealCaveat")}</p>
        </section>
      </SectionReveal>

      <SectionReveal>
        <section className="bg-card/60 py-14 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8"><SectionHeading eyebrow={t("lpFitEyebrow")} title={t("lpFitForTitle")} />
            <div className="mx-auto mt-10 grid max-w-5xl gap-5 md:grid-cols-2"><FitCard title={t("lpFitForLabel")} text={t("lpFitFor")} good /><FitCard title={t("lpFitNotForLabel")} text={t("lpFitNotFor")} /></div>
          </div>
        </section>
      </SectionReveal>

      <SectionReveal>
        <section id="faq" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-24"><SectionHeading eyebrow={t("lpFaqEyebrow")} title={t("lpFaqTitle")} />
          <Accordion type="single" collapsible className="mx-auto mt-8 max-w-3xl">{faqs.map(([q, a], i) => <AccordionItem key={q} value={`faq-${i}`}><AccordionTrigger>{q}</AccordionTrigger><AccordionContent>{a}</AccordionContent></AccordionItem>)}</Accordion>
          <Card className="mx-auto mt-16 flex max-w-5xl flex-col items-start justify-between gap-6 rounded-[28px] bg-primary p-7 text-primary-foreground sm:flex-row sm:items-center sm:p-10"><div><h2 className="text-2xl font-semibold">{t("lpCtaTitle")}</h2><p className="mt-2 max-w-xl text-primary-foreground/80">{t("lpCtaSub")}</p></div><div className="flex flex-wrap gap-3">{user ? <Button asChild variant="secondary" size="lg"><a href={roleDashboardPath(user.role)}>{t("dashboardNav")} <ArrowRight /></a></Button> : <AuthModalTrigger mode="register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 font-semibold text-accent-foreground transition hover:-translate-y-px">{t("lpHeroStart")} <ArrowRight size={18} /></AuthModalTrigger>}<Button asChild variant="outline" size="lg" className="rounded-xl border-white/40 bg-transparent text-white hover:bg-white/10"><a href="/privacy">{t("privacyTitle")}</a></Button></div></Card>
        </section>
      </SectionReveal>
    </main>
  );
}

function SectionHeading({ eyebrow, title, intro }) { return <header className="mx-auto max-w-3xl text-center"><p className="text-sm font-medium text-primary">{eyebrow}</p><h2 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-tight tracking-[-.035em]">{title}</h2>{intro && <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted-foreground">{intro}</p>}</header>; }
function ExampleBox({ label, text, positive }) { return <div className={`rounded-2xl border p-5 ${positive ? "border-success/30 bg-success/5" : "border-border bg-muted/50"}`}><p className="flex items-center gap-2 text-sm font-semibold">{positive && <Check size={16} className="text-success" />}{label}</p><p className="mt-3 text-sm leading-6 text-muted-foreground">“{text}”</p></div>; }
function DeadlineNote({ title }) { return <div className="rounded-xl bg-muted/60 px-4 py-3"><p className="text-sm font-semibold">{title}</p></div>; }
function FitCard({ title, text, good }) { return <Card className="rounded-2xl p-6 sm:p-7"><div className="flex items-center gap-2 text-sm font-semibold"><span className={`grid size-7 place-items-center rounded-xl ${good ? "bg-success/10 text-success" : "bg-accent text-accent-foreground"}`}>{good ? <Check size={16} /> : <Info size={16} />}</span>{title}</div><p className="mt-4 text-base leading-7 text-muted-foreground">{text}</p></Card>; }
function StatusCard({ t, index, compact = false }) { const cards = [[t("trackerReferenceLabel"), DEMO_CASE.reference], [t("lpTimelineReceived"), t("lpTimelineReceivedDate")], [t("lpTimelineReview"), t("lpTimelineReviewDate")], [t("trackerUpdatedAt"), t("lpHeroCardUpdate")]]; const [label, value] = cards[index]; return <Card className={`rounded-2xl border-border bg-card shadow-sm ${compact ? "p-4" : "p-5"}`}><div className="flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">{label}</span><span aria-hidden="true" className="size-2 rounded-full bg-primary" /></div><p className="mt-2 text-sm font-semibold leading-6">{value}</p></Card>; }
