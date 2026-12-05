"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileCheck2,
  FileText,
  Info,
  Lock,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useLang } from "@/components/language-switcher";
import { AuthModalTrigger, roleDashboardPath, useAuthSession } from "@/components/auth-modal";

const MOTION_EASE = [0.22, 1, 0.36, 1];

export default function Home() {
  const { t } = useLang();
  const auth = useAuthSession();
  const signedInUser = auth?.user;
  const prefersReducedMotion = useReducedMotion();
  const [openFaq, setOpenFaq] = useState(0);

  const storyCards = [
    {
      id: "received",
      title: t("lpFloat1Title"),
      meta: t("lpFloat1Meta"),
      bg: "var(--rti-color-info-soft)",
      fg: "var(--rti-color-info)",
      Icon: Send,
      side: "left",
    },
    {
      id: "review",
      title: t("lpFloat2Title"),
      meta: t("lpFloat2Meta"),
      bg: "var(--rti-color-brand-soft)",
      fg: "var(--rti-color-brand)",
      Icon: Clock,
      side: "left",
    },
    {
      id: "ready",
      title: t("lpFloat3Title"),
      meta: t("lpFloat3Meta"),
      bg: "var(--rti-color-success-soft)",
      fg: "var(--rti-color-success)",
      Icon: FileCheck2,
      side: "right",
    },
    {
      id: "appeal",
      title: t("lpFloat4Title"),
      meta: t("lpFloat4Meta"),
      bg: "var(--rti-color-warning-soft)",
      fg: "var(--rti-color-warning)",
      Icon: Scale,
      side: "right",
    },
  ];

  const exampleSteps = [
    {
      title: t("lpExampleStep1Title"),
      desc: t("lpExampleStep1Desc"),
      bg: "var(--rti-color-info-soft)",
      fg: "var(--rti-color-info)",
    },
    {
      title: t("lpExampleStep2Title"),
      desc: t("lpExampleStep2Desc"),
      bg: "var(--rti-color-brand-soft)",
      fg: "var(--rti-color-brand)",
    },
    {
      title: t("lpExampleStep3Title"),
      desc: t("lpExampleStep3Desc"),
      bg: "var(--rti-color-success-soft)",
      fg: "var(--rti-color-success)",
    },
    {
      title: t("lpExampleStep4Title"),
      desc: t("lpExampleStep4Desc"),
      bg: "var(--rti-color-warning-soft)",
      fg: "var(--rti-color-warning)",
    },
  ];

  const workflowSteps = [
    [t("lpStep1Num"), t("lpStep1Title"), t("lpStep1Desc")],
    [t("lpStep2Num"), t("lpStep2Title"), t("lpStep2Desc")],
    [t("lpStep3Num"), t("lpStep3Title"), t("lpStep3Desc")],
    [t("lpStep4Num"), t("lpStep4Title"), t("lpStep4Desc")],
  ];

  const checklist = [
    t("lpPrepCheck1"),
    t("lpPrepCheck2"),
    t("lpPrepCheck3"),
    t("lpPrepCheck4"),
  ];

  const trackTimeline = [
    { date: t("lpAfterDate1"), text: t("lpAfterStage1"), bg: "var(--rti-color-info-soft)", fg: "var(--rti-color-info)" },
    { date: t("lpAfterDate2"), text: t("lpAfterStage2"), bg: "var(--rti-color-brand-soft)", fg: "var(--rti-color-brand)" },
    { date: t("lpAfterDate3"), text: t("lpAfterStage3"), bg: "var(--rti-color-success-soft)", fg: "var(--rti-color-success)" },
    { date: t("lpAfterDate4"), text: t("lpAfterStage4"), bg: "var(--rti-color-warning-soft)", fg: "var(--rti-color-warning)" },
  ];

  const governanceCards = [
    [Scale, t("lpPrivacy1Title"), t("lpPrivacy1Desc")],
    [Lock, t("lpPrivacy2Title"), t("lpPrivacy2Desc")],
    [ShieldCheck, t("lpPrivacy3Title"), t("lpPrivacy3Desc")],
  ];

  const faqs = [
    [t("lpFaq1Q"), t("lpFaq1A")],
    [t("lpFaq2Q"), t("lpFaq2A")],
    [t("lpFaq3Q"), t("lpFaq3A")],
    [t("lpFaq4Q"), t("lpFaq4A")],
    [t("lpFaq5Q"), t("lpFaq5A")],
  ];

  const primaryCta = signedInUser ? (
    <a className="rti-btn-primary" href={roleDashboardPath(signedInUser.role)}>
      {t("dashboardNav")} <ArrowRight size={17} aria-hidden="true" />
    </a>
  ) : (
    <AuthModalTrigger mode="register" className="rti-btn-primary">
      {t("lpHeroStart")} <ArrowRight size={17} aria-hidden="true" />
    </AuthModalTrigger>
  );

  const renderStoryCard = (card, index) => {
    const Icon = card.Icon;
    return (
      <motion.div
        key={card.id}
        className="rti-card p-4"
        initial={prefersReducedMotion ? false : { y: 12 }}
        animate={{ y: 0 }}
        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
        transition={{
          duration: 0.7,
          delay: prefersReducedMotion ? 0 : 0.12 + index * 0.08,
          ease: MOTION_EASE,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <span
            className="rti-badge"
            style={{ backgroundColor: card.bg, color: card.fg }}
          >
            <Icon size={13} aria-hidden="true" />
            {card.title}
          </span>
          <span
            className="text-xs font-medium"
            style={{ color: "var(--rti-color-ink-muted)" }}
          >
            {t("lpFloatTag")}
          </span>
        </div>
        <p
          className="mt-2.5 text-sm font-medium"
          style={{ color: "var(--rti-color-ink-muted)" }}
        >
          {card.meta}
        </p>
      </motion.div>
    );
  };

  return (
    <main style={{ backgroundColor: "var(--rti-color-canvas)", color: "var(--rti-color-ink)" }}>
      {/* 1. Hero — Centered composition with surrounding RTI story cards & illustrative timeline */}
      <section className="py-8 sm:py-10 lg:py-12" data-enter>
        <div className="rti-container">
          <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Left flanking story cards (desktop) */}
            <div className="hidden space-y-4 lg:col-span-3 lg:block">
              {storyCards.slice(0, 2).map((card, i) => renderStoryCard(card, i))}
            </div>

            {/* Centered hero copy & actions */}
            <motion.div
              className="mx-auto max-w-[680px] text-center lg:col-span-6"
              initial={prefersReducedMotion ? false : { y: 14 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.7, ease: MOTION_EASE }}
            >
              <span
                className="rti-badge"
                style={{
                  backgroundColor: "var(--rti-color-accent)",
                  color: "var(--rti-color-accent-ink)",
                }}
              >
                <ShieldCheck size={14} aria-hidden="true" />
                {t("lpHeroEyebrow")}
              </span>

              <h1
                className="mt-5 font-bold tracking-tight"
                style={{
                  fontSize: "var(--rti-text-display-size)",
                  lineHeight: "var(--rti-text-display-leading)",
                  color: "var(--rti-color-ink)",
                }}
              >
                {t("lpHeroTitle")}
              </h1>

              <p
                className="mx-auto mt-5 max-w-[600px]"
                style={{
                  fontSize: "var(--rti-text-body-lg-size)",
                  lineHeight: "var(--rti-text-body-lg-leading)",
                  color: "var(--rti-color-ink-muted)",
                }}
              >
                {t("lpHeroSub")}
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {primaryCta}
                <a className="rti-btn-secondary" href="/track">
                  {t("lpHeroTrack")}
                </a>
              </div>

              <p
                className="mx-auto mt-4 flex max-w-xl items-center justify-center gap-2 text-sm"
                style={{ color: "var(--rti-color-ink-muted)" }}
              >
                <Info size={16} className="shrink-0" style={{ color: "var(--rti-color-brand)" }} aria-hidden="true" />
                <span>{t("lpHeroNote")}</span>
              </p>
            </motion.div>

            {/* Right flanking story cards (desktop) */}
            <div className="hidden space-y-4 lg:col-span-3 lg:block">
              {storyCards.slice(2, 4).map((card, i) => renderStoryCard(card, i + 2))}
            </div>
          </div>

          {/* Mobile/tablet stacked story cards */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:hidden">
            {storyCards.map((card, i) => renderStoryCard(card, i))}
          </div>

          {/* Single purposeful request-progress visual */}
          <motion.div
            className="rti-card-raised mt-7 w-full p-5 sm:p-6"
            initial={prefersReducedMotion ? false : { y: 16 }}
            animate={{ y: 0 }}
            transition={{ duration: 1.0, delay: prefersReducedMotion ? 0 : 0.15, ease: MOTION_EASE }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-b pb-4"
              style={{ borderColor: "var(--rti-color-border)" }}
            >
              <div>
                <p className="text-lg font-bold" style={{ color: "var(--rti-color-ink)" }}>
                  {t("lpExampleTitle")}
                </p>
                <p
                  className="mt-0.5 text-sm"
                  style={{ fontFamily: "var(--rti-font-mono)", color: "var(--rti-color-ink-muted)" }}
                >
                  {t("lpExampleRef")}
                </p>
              </div>
              <span
                className="rti-badge"
                style={{ backgroundColor: "var(--rti-color-info-soft)", color: "var(--rti-color-info)" }}
              >
                {t("lpExampleBadge")}
              </span>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {exampleSteps.map((step, index) => (
                <div
                  key={step.title}
                  className="rounded-[var(--rti-radius-md)] border p-4"
                  style={{
                    borderColor: "var(--rti-color-border)",
                    backgroundColor: "var(--rti-color-surface-muted)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rti-badge"
                      style={{ backgroundColor: step.bg, color: step.fg }}
                    >
                      0{index + 1}
                    </span>
                  </div>
                  <p className="mt-3 text-base font-semibold" style={{ color: "var(--rti-color-ink)" }}>
                    {step.title}
                  </p>
                  <p className="mt-1 text-sm leading-6" style={{ color: "var(--rti-color-ink-muted)" }}>
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Is RTI right for your question? */}
      <section id="is-rti-right" className="rti-section rti-section-muted">
        <div className="rti-container">
          <div className="rti-measure">
            <p className="text-sm font-semibold" style={{ color: "var(--rti-color-brand)" }}>
              {t("lpFitEyebrow")}
            </p>
            <h2
              className="mt-2 font-bold tracking-tight"
              style={{ fontSize: "var(--rti-text-h2-size)", lineHeight: "var(--rti-text-h2-leading)" }}
            >
              {t("lpFitTitle")}
            </h2>
            <p className="mt-3 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
              {t("lpFitSub")}
            </p>
            <p className="mt-2 text-sm font-medium" style={{ color: "var(--rti-color-ink-muted)" }}>
              {t("lpFitDisclaimer")}
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rti-card p-6">
              <div className="flex items-center gap-2.5">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--rti-radius-md)]"
                  style={{ backgroundColor: "var(--rti-color-success-soft)", color: "var(--rti-color-success)" }}
                >
                  <CheckCircle2 size={18} aria-hidden="true" />
                </span>
                <h3
                  className="font-semibold"
                  style={{
                    fontSize: "var(--rti-text-h3-size)",
                    lineHeight: "var(--rti-text-h3-leading)",
                    color: "var(--rti-color-ink)",
                  }}
                >
                  {t("lpFitGoodTitle")}
                </h3>
              </div>
              <ul className="mt-4 space-y-3 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="mt-1 shrink-0" style={{ color: "var(--rti-color-success)" }} aria-hidden="true" />
                  <span>{t("lpFitGood1")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="mt-1 shrink-0" style={{ color: "var(--rti-color-success)" }} aria-hidden="true" />
                  <span>{t("lpFitGood2")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="mt-1 shrink-0" style={{ color: "var(--rti-color-success)" }} aria-hidden="true" />
                  <span>{t("lpFitGood3")}</span>
                </li>
              </ul>
            </div>

            <div className="rti-card p-6">
              <div className="flex items-center gap-2.5">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--rti-radius-md)]"
                  style={{ backgroundColor: "var(--rti-color-danger-soft)", color: "var(--rti-color-danger)" }}
                >
                  <XCircle size={18} aria-hidden="true" />
                </span>
                <h3
                  className="font-semibold"
                  style={{
                    fontSize: "var(--rti-text-h3-size)",
                    lineHeight: "var(--rti-text-h3-leading)",
                    color: "var(--rti-color-ink)",
                  }}
                >
                  {t("lpFitOtherTitle")}
                </h3>
              </div>
              <ul className="mt-4 space-y-3 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
                <li className="flex items-start gap-2.5">
                  <AlertCircle size={17} className="mt-1 shrink-0" style={{ color: "var(--rti-color-coral)" }} aria-hidden="true" />
                  <span>{t("lpFitOther1")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <AlertCircle size={17} className="mt-1 shrink-0" style={{ color: "var(--rti-color-coral)" }} aria-hidden="true" />
                  <span>{t("lpFitOther2")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <AlertCircle size={17} className="mt-1 shrink-0" style={{ color: "var(--rti-color-coral)" }} aria-hidden="true" />
                  <span>{t("lpFitOther3")}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-6">
            <a
              href="#faq"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-base font-semibold hover:underline"
              style={{ color: "var(--rti-color-brand)" }}
            >
              {t("lpFitGuideLink")} <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* 3. How your request moves */}
      <section id="how-it-works" className="rti-section">
        <div className="rti-container">
          <div className="rti-measure">
            <p className="text-sm font-semibold" style={{ color: "var(--rti-color-brand)" }}>
              {t("lpStepsEyebrow")}
            </p>
            <h2
              className="mt-2 font-bold tracking-tight"
              style={{ fontSize: "var(--rti-text-h2-size)", lineHeight: "var(--rti-text-h2-leading)" }}
            >
              {t("lpStepsTitle")}
            </h2>
            <p className="mt-3 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
              {t("lpStepsSub")}
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {workflowSteps.map(([num, title, desc]) => (
              <div key={num} className="rti-card flex flex-col p-6">
                <span
                  className="inline-flex w-fit items-center rounded-[var(--rti-radius-sm)] px-2.5 py-1 text-xs font-bold"
                  style={{
                    backgroundColor: "var(--rti-color-brand-soft)",
                    color: "var(--rti-color-brand)",
                    fontFamily: "var(--rti-font-mono)",
                  }}
                >
                  {num}
                </span>
                <h3
                  className="mt-4 font-semibold"
                  style={{
                    fontSize: "var(--rti-text-h3-size)",
                    lineHeight: "var(--rti-text-h3-leading)",
                    color: "var(--rti-color-ink)",
                  }}
                >
                  {title}
                </h3>
                <p className="mt-2 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Understand the timelines */}
      <section id="timelines" className="rti-section rti-section-muted">
        <div className="rti-container">
          <div className="rti-measure">
            <p className="text-sm font-semibold" style={{ color: "var(--rti-color-brand)" }}>
              {t("lpRulesEyebrow")}
            </p>
            <h2
              className="mt-2 font-bold tracking-tight"
              style={{ fontSize: "var(--rti-text-h2-size)", lineHeight: "var(--rti-text-h2-leading)" }}
            >
              {t("lpRulesTitle")}
            </h2>
            <p className="mt-3 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
              {t("lpRulesSub")}
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rti-card p-6">
              <div className="flex items-center justify-between gap-3">
                <span
                  className="rti-badge"
                  style={{ backgroundColor: "var(--rti-color-brand-soft)", color: "var(--rti-color-brand)" }}
                >
                  <Clock size={14} aria-hidden="true" />
                  {t("lpRule1Metric")}
                </span>
              </div>
              <h3
                className="mt-4 font-semibold"
                style={{
                  fontSize: "var(--rti-text-h3-size)",
                  lineHeight: "var(--rti-text-h3-leading)",
                  color: "var(--rti-color-ink)",
                }}
              >
                {t("lpRule1Title")}
              </h3>
              <p className="mt-2 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
                {t("lpRule1Desc")}
              </p>
            </div>

            <div className="rti-card p-6">
              <div className="flex items-center justify-between gap-3">
                <span
                  className="rti-badge"
                  style={{ backgroundColor: "var(--rti-color-warning-soft)", color: "var(--rti-color-warning)" }}
                >
                  <AlertCircle size={14} aria-hidden="true" />
                  {t("lpRule2Metric")}
                </span>
              </div>
              <h3
                className="mt-4 font-semibold"
                style={{
                  fontSize: "var(--rti-text-h3-size)",
                  lineHeight: "var(--rti-text-h3-leading)",
                  color: "var(--rti-color-ink)",
                }}
              >
                {t("lpRule2Title")}
              </h3>
              <p className="mt-2 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
                {t("lpRule2Desc")}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-2xl text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
              {t("lpRulesExtra")}
            </p>
            <a
              href="#faq"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-base font-semibold hover:underline"
              style={{ color: "var(--rti-color-brand)" }}
            >
              {t("lpRulesGuideLink")} <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* 5. Prepare a clear request */}
      <section id="prepare-request" className="rti-section">
        <div className="rti-container grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6">
            <p className="text-sm font-semibold" style={{ color: "var(--rti-color-brand)" }}>
              {t("lpPrepEyebrow")}
            </p>
            <h2
              className="mt-2 font-bold tracking-tight"
              style={{ fontSize: "var(--rti-text-h2-size)", lineHeight: "var(--rti-text-h2-leading)" }}
            >
              {t("lpPrepTitle")}
            </h2>
            <p className="mt-3 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
              {t("lpPrepSub")}
            </p>

            <ul className="mt-6 space-y-3 text-base leading-7" style={{ color: "var(--rti-color-ink)" }}>
              {checklist.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2
                    size={18}
                    className="mt-1 shrink-0"
                    style={{ color: "var(--rti-color-success)" }}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <p
              className="mt-6 flex items-start gap-2.5 rounded-[var(--rti-radius-md)] border p-4 text-sm leading-6"
              style={{
                borderColor: "var(--rti-color-border)",
                backgroundColor: "var(--rti-color-surface-muted)",
                color: "var(--rti-color-ink-muted)",
              }}
            >
              <Sparkles size={17} className="mt-0.5 shrink-0" style={{ color: "var(--rti-color-brand)" }} aria-hidden="true" />
              <span>{t("lpPrepAiNote")}</span>
            </p>
          </div>

          <div className="rti-card p-6 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold" style={{ color: "var(--rti-color-ink)" }}>
                {t("lpPrepExampleLabel")}
              </p>
              <span
                className="rti-badge"
                style={{ backgroundColor: "var(--rti-color-info-soft)", color: "var(--rti-color-info)" }}
              >
                {t("lpExampleBadge")}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div
                className="rounded-[var(--rti-radius-md)] border p-4"
                style={{
                  borderColor: "var(--rti-color-border)",
                  backgroundColor: "var(--rti-color-danger-soft)",
                }}
              >
                <p className="text-xs font-semibold" style={{ color: "var(--rti-color-danger)" }}>
                  {t("lpPrepBeforeLabel")}
                </p>
                <p className="mt-1.5 text-base leading-7" style={{ color: "var(--rti-color-ink)" }}>
                  {t("lpPrepBeforeText")}
                </p>
              </div>

              <div
                className="rounded-[var(--rti-radius-md)] border p-4"
                style={{
                  borderColor: "var(--rti-color-border)",
                  backgroundColor: "var(--rti-color-success-soft)",
                }}
              >
                <p className="text-xs font-semibold" style={{ color: "var(--rti-color-success)" }}>
                  {t("lpPrepAfterLabel")}
                </p>
                <p className="mt-1.5 text-base leading-7" style={{ color: "var(--rti-color-ink)" }}>
                  {t("lpPrepAfterText")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Track updates and responses */}
      <section id="track-updates" className="rti-section rti-section-muted">
        <div className="rti-container grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6">
            <p className="text-sm font-semibold" style={{ color: "var(--rti-color-brand)" }}>
              {t("lpAfterEyebrow")}
            </p>
            <h2
              className="mt-2 font-bold tracking-tight"
              style={{ fontSize: "var(--rti-text-h2-size)", lineHeight: "var(--rti-text-h2-leading)" }}
            >
              {t("lpAfterTitle")}
            </h2>
            <p className="mt-3 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
              {t("lpAfterSub")}
            </p>

            <div className="mt-5">
              <a
                href="#faq"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-base font-semibold hover:underline"
                style={{ color: "var(--rti-color-brand)" }}
              >
                {t("lpAfterAppealLink")} <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="rti-card p-6 lg:col-span-6">
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-b pb-4"
              style={{ borderColor: "var(--rti-color-border)" }}
            >
              <div>
                <p
                  className="text-base font-bold"
                  style={{ fontFamily: "var(--rti-font-mono)", color: "var(--rti-color-ink)" }}
                >
                  {t("lpAfterCardRef")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rti-badge"
                  style={{ backgroundColor: "var(--rti-color-success-soft)", color: "var(--rti-color-success)" }}
                >
                  <CheckCircle2 size={13} aria-hidden="true" />
                  {t("lpAfterStatusLabel")}
                </span>
                <span
                  className="rti-badge"
                  style={{ backgroundColor: "var(--rti-color-info-soft)", color: "var(--rti-color-info)" }}
                >
                  {t("lpAfterBadge")}
                </span>
              </div>
            </div>

            <ol className="mt-5 space-y-3">
              {trackTimeline.map((item) => (
                <li
                  key={item.text}
                  className="flex flex-col gap-1 rounded-[var(--rti-radius-md)] border p-3 sm:flex-row sm:items-center sm:justify-between"
                  style={{
                    borderColor: "var(--rti-color-border)",
                    backgroundColor: "var(--rti-color-surface-muted)",
                  }}
                >
                  <span className="text-base font-medium" style={{ color: "var(--rti-color-ink)" }}>
                    {item.text}
                  </span>
                  <span
                    className="rti-badge w-fit shrink-0"
                    style={{ backgroundColor: item.bg, color: item.fg }}
                  >
                    {item.date}
                  </span>
                </li>
              ))}
            </ol>

            <div
              className="mt-5 grid gap-3 rounded-[var(--rti-radius-md)] border p-4 sm:grid-cols-2"
              style={{ borderColor: "var(--rti-color-border)" }}
            >
              <div>
                <p className="text-xs font-semibold" style={{ color: "var(--rti-color-ink-muted)" }}>
                  {t("lpAfterReplyLabel")}
                </p>
                <p className="mt-1 text-sm leading-6" style={{ color: "var(--rti-color-ink)" }}>
                  {t("lpAfterReplyText")}
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm font-medium" style={{ color: "var(--rti-color-brand)" }}>
                <FileText size={16} className="shrink-0" aria-hidden="true" />
                <span>{t("lpAfterDocLabel")}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Who handles decisions and your data */}
      <section id="privacy-data" className="rti-section">
        <div className="rti-container">
          <div className="rti-measure">
            <p className="text-sm font-semibold" style={{ color: "var(--rti-color-brand)" }}>
              {t("lpPrivacyEyebrow")}
            </p>
            <h2
              className="mt-2 font-bold tracking-tight"
              style={{ fontSize: "var(--rti-text-h2-size)", lineHeight: "var(--rti-text-h2-leading)" }}
            >
              {t("lpPrivacyTitle")}
            </h2>
            <p className="mt-3 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
              {t("lpPrivacySub")}
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {governanceCards.map(([Icon, title, desc]) => (
              <div key={title} className="rti-card p-6">
                <span
                  className="grid h-10 w-10 place-items-center rounded-[var(--rti-radius-md)]"
                  style={{ backgroundColor: "var(--rti-color-brand-soft)", color: "var(--rti-color-brand)" }}
                >
                  <Icon size={20} aria-hidden="true" />
                </span>
                <h3
                  className="mt-4 font-semibold"
                  style={{
                    fontSize: "var(--rti-text-h3-size)",
                    lineHeight: "var(--rti-text-h3-leading)",
                    color: "var(--rti-color-ink)",
                  }}
                >
                  {title}
                </h3>
                <p className="mt-2 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Common questions and next step */}
      <section id="faq" className="rti-section rti-section-muted">
        <div className="rti-container">
          <div className="rti-measure">
            <p className="text-sm font-semibold" style={{ color: "var(--rti-color-brand)" }}>
              {t("lpFaqEyebrow")}
            </p>
            <h2
              className="mt-2 font-bold tracking-tight"
              style={{ fontSize: "var(--rti-text-h2-size)", lineHeight: "var(--rti-text-h2-leading)" }}
            >
              {t("lpFaqTitle")}
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {faqs.map(([question, answer], index) => {
              const isOpen = openFaq === index;
              const panelId = `faq-panel-${index}`;
              return (
                <div key={question} className="rti-card overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-4 px-6 py-4 text-left text-base font-semibold"
                    style={{ color: "var(--rti-color-ink)" }}
                  >
                    <span>{question}</span>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      className={`shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                      style={{ color: "var(--rti-color-ink-muted)" }}
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={panelId}
                      className="border-t px-6 pb-5 pt-3 text-base leading-7"
                      style={{
                        borderColor: "var(--rti-color-border)",
                        color: "var(--rti-color-ink-muted)",
                      }}
                    >
                      {answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="rti-card-raised mt-10 flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-xl">
              <h3
                className="font-semibold"
                style={{
                  fontSize: "var(--rti-text-h3-size)",
                  lineHeight: "var(--rti-text-h3-leading)",
                  color: "var(--rti-color-ink)",
                }}
              >
                {t("lpCtaTitle")}
              </h3>
              <p className="mt-2 text-base leading-7" style={{ color: "var(--rti-color-ink-muted)" }}>
                {t("lpCtaSub")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {primaryCta}
              <a className="rti-btn-secondary" href="#is-rti-right">
                {t("lpCtaGuideLink")}
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
