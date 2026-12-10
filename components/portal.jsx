"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { EXEMPTION_CLAUSES } from "@/lib/decisions";
import { useLang } from "@/components/language-switcher";
import { WorkspaceShell } from "@/components/workspace-shell";
import { CaseLine, computeCaseTiming } from "@/components/case-line";
import { fillDraftPlaceholders } from "@/lib/draft-placeholders";
import {
  decisionStatusLabel,
  formatDateLocale,
  outcomeLabel,
  statusLabel,
  translateApiMessage,
  translateTimelineMessage,
} from "@/lib/i18n";

function StatusBadge({ app, lang }) {
  const isHi = lang === "hi";
  if (app?.deadline?.deemedRefusal) {
    return (
      <span className="inline-flex items-center gap-1 px-gutter-sm py-1 bg-coral text-on-coral font-label text-label-md rounded-sm">
        <span className="material-symbols-outlined text-label-md" aria-hidden="true">warning</span>
        <span>{isHi ? "अपील अवधि खुली है" : "Appeal window open"}</span>
      </span>
    );
  }
  if (app?.officialResponse?.body || app?.status === "approved" || app?.status === "response_published" || app?.status === "closed") {
    return (
      <span className="inline-flex items-center gap-1 px-gutter-sm py-1 bg-acid-lime text-on-acid-lime font-label text-label-md rounded-sm">
        <span className="material-symbols-outlined text-label-md" aria-hidden="true">check_circle</span>
        <span>{statusLabel(app.status, lang)}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-gutter-sm py-1 bg-cobalt-tint dark:bg-dark-surface-container-high text-on-cobalt-tint dark:text-dark-on-surface font-label text-label-md rounded-sm">
      <span className="material-symbols-outlined text-label-md" aria-hidden="true">hourglass_top</span>
      <span>{statusLabel(app?.status || "submitted", lang)}</span>
    </span>
  );
}

export default function Portal({ user, initialData }) {
  const { lang, t } = useLang();
  const isHi = lang === "hi";
  const router = useRouter();
  const searchParams = useSearchParams();
  const isOfficer = user?.role !== "citizen";

  const [apps, setApps] = useState(initialData?.applications || []);
  const [appeals, setAppeals] = useState(initialData?.appeals || []);
  const [notifications, setNotifications] = useState(initialData?.notifications || []);
  const [authorities, setAuthorities] = useState(initialData?.authorities || []);
  const [departments, setDepartments] = useState(initialData?.departments || []);
  const [selected, setSelected] = useState(
    isOfficer && initialData?.applications?.length ? initialData.applications[0] : null
  );
  const [notice, setNotice] = useState("");
  const [uploadProgress, setUploadProgress] = useState(null);
  const [trackRef, setTrackRef] = useState("");
  const [trackFeedback, setTrackFeedback] = useState("");
  const [reqSearch, setReqSearch] = useState("");
  const [reqFilter, setReqFilter] = useState("all");
  const [docSearch, setDocSearch] = useState("");

  // New request form state (SCR-008)
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [mobile, setMobile] = useState("");
  const [lifeOrLibertyRequested, setLifeOrLibertyRequested] = useState(false);
  const [lifeOrLibertyReason, setLifeOrLibertyReason] = useState("");
  const [bplClaimed, setBplClaimed] = useState(false);
  const [bplCardNumber, setBplCardNumber] = useState("");
  const [assist, setAssist] = useState(null);
  const [assistLoading, setAssistLoading] = useState(false);
  const [assistNotice, setAssistNotice] = useState("");

  const urlView = searchParams?.get("view") || "journey";
  const urlScope = searchParams?.get("scope") || "queue";

  const load = async () => {
    try {
      const r = await fetch("/api/applications", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      const list = d.applications || [];
      setApps(list);
      if (isOfficer && list.length && !selected) {
        setSelected(list[0]);
      }
    } catch {}
  };

  const loadAppeals = async () => {
    if (isOfficer) return;
    try {
      const r = await fetch("/api/appeals", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      setAppeals(d.appeals || []);
    } catch {}
  };

  const loadNotifications = async () => {
    try {
      const r = await fetch("/api/notifications", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      setNotifications(d.notifications || []);
    } catch {}
  };

  useEffect(() => {
    if (initialData) return;
    void load();
    void loadAppeals();
    void loadNotifications();
    if (isOfficer) {
      fetch("/api/authorities", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { authorities: [], departments: [] }))
        .then((d) => {
          setAuthorities(d.authorities || []);
          setDepartments(d.departments || []);
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!isOfficer && urlView !== "detail") {
      setSelected(null);
    }
  }, [urlView, isOfficer]);

  async function runAssist() {
    setAssistLoading(true);
    setAssistNotice("");
    try {
      const r = await fetch("/api/applications/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, body }),
      });
      const d = await r.json();
      if (!r.ok || !d.available) {
        setAssist(null);
        setAssistNotice(
          translateApiMessage(
            d.error || d.message || "AI assistance is unavailable right now. You can submit your application directly.",
            lang
          )
        );
        return;
      }
      setAssist(d);
    } catch {
      setAssist(null);
      setAssistNotice(t("aiUnavailable"));
    } finally {
      setAssistLoading(false);
    }
  }

  async function submitApplication(e) {
    e.preventDefault();
    setNotice("");
    const payload = {
      subject,
      body,
      mobile: mobile || undefined,
      lifeOrLibertyRequested,
      lifeOrLibertyReason: lifeOrLibertyRequested ? lifeOrLibertyReason : undefined,
      bplClaimed,
      bplCardNumber: bplClaimed ? bplCardNumber : undefined,
    };
    try {
      const r = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setNotice(translateApiMessage(d.error || "Action failed", lang));
      setNotice(`${t("submitBtn")}: ${d.application.reference}`);
      setSubject("");
      setBody("");
      setMobile("");
      setLifeOrLibertyRequested(false);
      setLifeOrLibertyReason("");
      setBplClaimed(false);
      setBplCardNumber("");
      setAssist(null);
      setAssistNotice("");
      setSelected(d.application);
      router.push("/dashboard/citizen");
      await load();
    } catch {
      setNotice(translateApiMessage("Action failed", lang));
    }
  }

  async function act(id, action, responseBody, includedDocumentIds, pioDecision) {
    const isDraft = action === "draft" || action === "draft-regenerate";
    const patchBody =
      action === "approve"
        ? { officialResponse: responseBody, includedDocumentIds, pioDecision }
        : action === "draft-regenerate"
        ? { force: true }
        : action === "patch"
        ? responseBody
        : undefined;
    try {
      const r = await fetch(isDraft ? `/api/applications/${id}/draft` : `/api/applications/${id}`, {
        method: isDraft ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: patchBody ? JSON.stringify(patchBody) : undefined,
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        const errMsg = translateApiMessage(d.error || "Action failed", lang);
        setNotice(errMsg);
        return { ok: false, error: errMsg };
      }
      const application = isDraft && d.application.ai?.draft
        ? { ...d.application, ai: { ...d.application.ai, draft: fillDraftPlaceholders(d.application.ai.draft, d.application, user, lang) } }
        : d.application;
      const isTransfer = action === "patch" && Boolean(patchBody?.transfer);
      if (isTransfer) {
        setApps((prev) => prev.filter((item) => item._id !== application._id));
        setSelected((prev) => (prev?._id === application._id ? null : prev));
        setNotice(
          isHi
            ? `${application.reference || ""} सफलतापूर्वक स्थानांतरित कर दिया गया।`
            : `${application.reference || "Application"} transferred successfully.`
        );
      } else {
        setSelected(application);
        setApps((prev) => prev.map((item) => (item._id === application._id ? application : item)));
        setNotice(
          action === "draft"
            ? t("aiDraftGenerated")
            : action === "patch"
            ? t("caseWorkflowUpdated")
            : t("officialResponseIssued")
        );
      }
      void load();
      void loadNotifications();
      return { ok: true, application };
    } catch {
      const errMsg = translateApiMessage("Action failed", lang);
      setNotice(errMsg);
      return { ok: false, error: errMsg };
    }
  }

  async function upload(e, id) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    setUploadProgress({ percent: 0, filename: file.name });
    try {
      const d = await new Promise((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", `/api/applications/${id}/documents`);
        request.upload.onprogress = (event) => {
          setUploadProgress({ percent: event.lengthComputable ? Math.round((event.loaded / event.total) * 100) : null, filename: file.name });
        };
        request.onload = () => {
          let payload = {};
          try { payload = JSON.parse(request.responseText || "{}"); } catch { /* Keep API error fallback. */ }
          if (request.status >= 200 && request.status < 300) resolve(payload);
          else reject(new Error(payload.error || "Action failed"));
        };
        request.onerror = () => reject(new Error("Action failed"));
        request.send(fd);
      });
      if (d.application) setSelected(d.application);
      setNotice(isOfficer ? t("officerRecordUploaded") : t("docUploaded"));
      setUploadProgress({ percent: 100, filename: file.name, complete: true });
      window.setTimeout(() => setUploadProgress(null), 700);
      void load();
    } catch (error) {
      setUploadProgress(null);
      setNotice(translateApiMessage(error.message || "Action failed", lang));
    }
  }

  function handleQuickTrack(e) {
    e.preventDefault();
    const cleaned = trackRef.trim().toUpperCase();
    if (!cleaned) {
      setTrackFeedback(isHi ? "RTI-2026-041892 जैसी संदर्भ संख्या दर्ज करें" : "Enter a reference ID like RTI-2026-041892");
      return;
    }
    const match = apps.find((a) => (a.reference || "").toUpperCase() === cleaned);
    if (match) {
      setSelected(match);
      setTrackFeedback("");
    } else {
      router.push(`/track?ref=${encodeURIComponent(cleaned)}`);
    }
  }

  const primaryApp = useMemo(
    () => apps.find((a) => !a.deadline?.completed && !a.officialResponse?.body) || apps[0] || null,
    [apps]
  );
  const overdueApp = useMemo(() => apps.find((a) => a.deadline?.deemedRefusal), [apps]);
  const repliedApp = useMemo(
    () => apps.find((a) => Boolean(a.officialResponse?.body) || a.status === "response_published"),
    [apps]
  );

  // Officer Desk (SCR-005)
  if (isOfficer) {
    return (
      <WorkspaceShell user={user} transferProgress={uploadProgress}>
        <OfficerDeskView
          user={user}
          apps={apps}
          scope={urlScope}
          selected={selected}
          onSelect={setSelected}
          authorities={authorities}
          departments={departments}
          notice={notice}
          onAction={act}
          onUpload={upload}
          lang={lang}
          t={t}
        />
      </WorkspaceShell>
    );
  }

  // Citizen Request Detail (SCR-009)
  if (selected) {
    const appeal = appeals.find(
      (a) => String(a.application?._id || a.application) === String(selected._id)
    );
    return (
      <WorkspaceShell user={user} transferProgress={uploadProgress}>
        <RequestDetailView
          app={selected}
          appeal={appeal}
          notice={notice}
          onBack={() => setSelected(null)}
          onAppealCreated={() => {
            void loadAppeals();
            setNotice(t("firstAppealFiled"));
          }}
          onUpload={upload}
          lang={lang}
          t={t}
        />
      </WorkspaceShell>
    );
  }

  // Citizen New Request Wizard (SCR-008)
  if (urlView === "new") {
    return (
      <WorkspaceShell user={user} transferProgress={uploadProgress}>
        <NewRequestView
          subject={subject}
          setSubject={setSubject}
          body={body}
          setBody={setBody}
          mobile={mobile}
          setMobile={setMobile}
          lifeOrLibertyRequested={lifeOrLibertyRequested}
          setLifeOrLibertyRequested={setLifeOrLibertyRequested}
          lifeOrLibertyReason={lifeOrLibertyReason}
          setLifeOrLibertyReason={setLifeOrLibertyReason}
          bplClaimed={bplClaimed}
          setBplClaimed={setBplClaimed}
          bplCardNumber={bplCardNumber}
          setBplCardNumber={setBplCardNumber}
          assist={assist}
          assistLoading={assistLoading}
          assistNotice={assistNotice}
          setAssist={setAssist}
          runAssist={runAssist}
          onSubmit={submitApplication}
          notice={notice}
          lang={lang}
          t={t}
        />
      </WorkspaceShell>
    );
  }

  // Citizen Home (SCR-004)
  const primaryTiming = primaryApp ? computeCaseTiming(primaryApp) : null;

  return (
    <WorkspaceShell user={user} transferProgress={uploadProgress}>
      <div key={`citizen-${urlView || "home"}`} className="motion-view-enter flex flex-col gap-section">
        {/* Top Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="inline-flex items-center gap-gutter-sm px-gutter-sm py-1 bg-light-surface-container dark:bg-dark-surface-container rounded-sm">
            <span className="material-symbols-outlined text-label-lg text-light-on-surface dark:text-dark-on-surface" aria-hidden="true">
              info
            </span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {isHi
                ? `नागरिक कार्यक्षेत्र · ${apps.length} प्रकरण`
                : `Citizen workspace · ${apps.length} ${apps.length === 1 ? "case" : "cases"}`}
            </span>
          </div>

          <Link
            href="/dashboard/citizen?view=new"
            className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md py-gutter-xs bg-electric-cobalt text-on-electric-cobalt font-label text-label-md rounded-sm hover:opacity-90"
          >
            <span className="material-symbols-outlined text-label-md" aria-hidden="true">add</span>
            <span>{isHi ? "नया अनुरोध" : "New request"}</span>
          </Link>
        </div>

        {notice && (
          <div role="status" className="px-gutter-md py-gutter-sm bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm font-label text-label-md">
            {notice}
          </div>
        )}

        {apps.length === 0 ? (
          /* Empty State View (SCR-004) */
          <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-xl max-w-2xl flex flex-col gap-gutter-lg">
            <span className="inline-flex items-center gap-1 self-start px-gutter-sm py-0.5 bg-acid-lime text-on-acid-lime font-label text-label-sm rounded-sm">
              <span className="material-symbols-outlined text-label-md" aria-hidden="true">edit_note</span>
              <span>{isHi ? "अभी कोई आवेदन नहीं" : "No applications yet"}</span>
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              {isHi ? "अपना पहला सार्वजनिक अभिलेख प्रश्न पूछें" : "Ask your first public record question"}
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              {isHi
                ? "स्पष्ट अनुरोध लिखने और उसकी वैधानिक समय-सीमा ट्रैक करने के लिए निर्देशित संकेतों का उपयोग करें।"
                : "Use guided prompts to write a clear request and track its statutory deadline."}
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <Link
                href="/dashboard/citizen?view=new"
                className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90"
              >
                <span>{isHi ? "अनुरोध शुरू करें" : "Start a request"}</span>
                <span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span>
              </Link>
              <Link
                href="/track"
                className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-lg py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline dark:border-dark-outline font-label text-label-lg rounded-sm hover:bg-light-surface-container"
              >
                <span>{isHi ? "संदर्भ से ट्रैक करें" : "Track by reference"}</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Editorial Hero Headline */}
            {urlView === "journey" && primaryApp && (
              <>
                <section aria-labelledby="citizen-hero-heading" className="flex flex-col gap-gutter-md">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="inline-flex items-center gap-1 px-gutter-sm py-1 bg-acid-lime text-on-acid-lime border border-light-outline font-label text-label-sm rounded-sm">
                      <span className="material-symbols-outlined text-label-md" aria-hidden="true">schedule</span>
                      <span>{isHi ? "सक्रिय यात्रा" : "Active journey"}</span>
                    </span>
                    <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {primaryApp.reference}
                    </span>
                  </div>
                  <h1
                    id="citizen-hero-heading"
                    className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance max-w-4xl"
                  >
                    {primaryApp.officialResponse?.body
                      ? isHi ? "आपका आरटीआई उत्तर देखने के लिए तैयार है" : "Your RTI reply is ready to inspect"
                      : isHi
                      ? `आपके अनुरोध को ${primaryTiming.elapsedDays} दिन हो चुके हैं`
                      : `Your request is ${primaryTiming.elapsedDays} ${primaryTiming.elapsedDays === 1 ? "day" : "days"} in`}
                  </h1>
                </section>

                {/* Asymmetric Hero Grid: Active Case (8 cols) + Quick Reference Tracker (4 cols) */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start" aria-label="Active case and tracker">
                  <article className="lg:col-span-8 bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg md:p-gutter-xl flex flex-col justify-between gap-gutter-xl">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-gutter-lg">
                      <div className="flex flex-col gap-gutter-sm max-w-xl">
                        <div className="inline-flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">account_balance</span>
                          <span className="font-label text-label-md">
                            {primaryApp.department || primaryApp.recommendedDepartment || (isHi ? "प्राधिकरण आवंटन लंबित" : "Authority assignment pending")}
                          </span>
                        </div>
                        <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface text-balance">
                          {primaryApp.subject}
                        </h2>
                        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty line-clamp-2">
                          {primaryApp.ai?.summary || primaryApp.body}
                        </p>
                      </div>

                      <div className="shrink-0 bg-lime-tint text-on-lime-tint border border-light-outline-variant dark:border-dark-outline-variant rounded-sm px-gutter-lg py-gutter-md flex flex-col items-start md:items-end justify-center">
                        <span className="font-display text-display-md-mobile md:text-display-md tabular-nums leading-none">
                          {primaryTiming.remainingDays}
                        </span>
                        <span className="font-label text-label-lg">{isHi ? "दिन शेष" : "days left"}</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          {isHi
                            ? `केस लाइन · ${primaryTiming.totalDays}-दिवसीय वैधानिक अवधि`
                            : `Case line · ${primaryTiming.totalDays}-day statutory clock`}
                        </span>
                        <StatusBadge app={primaryApp} lang={lang} />
                      </div>
                      <CaseLine app={primaryApp} />
                      <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm">
                        <button
                          type="button"
                          onClick={() => setSelected(primaryApp)}
                          className="inline-flex items-center gap-1 font-label text-label-lg text-electric-cobalt dark:text-dark-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt rounded-sm min-h-[44px]"
                        >
                          <span>{isHi ? "पूरी केस फ़ाइल खोलें" : "Open full case file"}</span>
                          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span>
                        </button>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {primaryApp.bpl?.claimed
                            ? isHi ? "शुल्क: ₹0 (BPL दावा)" : "Fee: ₹0 (BPL claimed)"
                            : isHi ? "शुल्क: ₹10 मानक शुल्क" : "Fee: ₹10 standard fee"}
                        </span>
                      </div>
                    </div>
                  </article>

                  {/* Track by number (4 cols) */}
                  <aside className="lg:col-span-4 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-lg">
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <span className="material-symbols-outlined text-light-on-surface dark:text-dark-on-surface" aria-hidden="true">qr_code_scanner</span>
                        <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                          {isHi ? "संख्या से ट्रैक करें" : "Track by number"}
                        </h2>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isHi ? "किसी भी सक्रिय या पुराने आरटीआई आवेदन पर सीधे जाएं।" : "Jump straight to any active or past RTI application."}
                      </p>
                    </div>

                    <form onSubmit={handleQuickTrack} className="flex flex-col gap-gutter-md" noValidate>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          {isHi ? "संदर्भ संख्या" : "Reference number"}
                        </span>
                        <div className="relative flex items-center">
                          <span className="material-symbols-outlined absolute left-3 text-light-on-surface-variant pointer-events-none" aria-hidden="true">
                            search
                          </span>
                          <input
                            type="text"
                            value={trackRef}
                            onChange={(e) => setTrackRef(e.target.value)}
                            placeholder={primaryApp.reference || "RTI-2026-041892"}
                            className="min-h-[44px] w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-mono text-mono-md placeholder:text-light-on-surface-variant focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                          />
                        </div>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {trackFeedback || t("trackerReferenceHint")}
                        </span>
                      </label>

                      <div className="flex items-center gap-gutter-sm">
                        <button
                          type="submit"
                          className="flex-1 inline-flex items-center justify-center min-h-[44px] px-gutter-md py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90"
                        >
                          <span>{isHi ? "अनुरोध ट्रैक करें" : "Track request"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTrackRef(primaryApp.reference || "")}
                          className="inline-flex items-center justify-center min-h-[44px] px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md rounded-sm hover:border-light-outline"
                        >
                          <span>{isHi ? "सक्रिय भरें" : "Fill active"}</span>
                        </button>
                      </div>
                    </form>
                  </aside>
                </section>

                {/* Do next Area */}
                <section aria-labelledby="do-next-heading" className="flex flex-col gap-gutter-md">
                  <div className="flex items-baseline justify-between gap-gutter-md">
                    <h2 id="do-next-heading" className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                      {isHi ? "आगे क्या करें" : "Do next"}
                    </h2>
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isHi ? "तात्कालिकता के अनुसार" : "Sized by urgency"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-start">
                    <article className="md:col-span-6 bg-coral border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-lg">
                      <div className="flex flex-col gap-gutter-sm">
                        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                          <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-light-outline text-light-surface font-label text-label-sm rounded-sm">
                            <span className="material-symbols-outlined text-label-md" aria-hidden="true">warning</span>
                            <span>
                              {overdueApp
                                ? isHi ? "अत्यावश्यक · अपील अवधि खुली" : "Urgent · Appeal window open"
                                : isHi ? "प्रथम अपील अधिकार" : "First Appeal right"}
                            </span>
                          </span>
                          {overdueApp && (
                            <span className="font-mono text-mono-md tabular-nums text-on-coral">
                              {overdueApp.reference}
                            </span>
                          )}
                        </div>
                        <h3 className="font-headline text-headline-md text-on-coral">
                          {overdueApp
                            ? isHi ? "प्रथम अपील शुरू करें" : "Start a first appeal"
                            : isHi ? "जानें कब अपील करनी है" : "Know when to escalate"}
                        </h3>
                        <p className="font-body text-body-md text-on-coral text-pretty">
                          {overdueApp
                            ? isHi
                              ? `${overdueApp.subject} आपकी समीक्षा के लिए तैयार है। अपील तैयार करने से पहले उत्तर इतिहास देखें।`
                              : `${overdueApp.subject} is ready for your review. Check the reply history before preparing an appeal.`
                            : isHi
                            ? "अपील सही अगला कदम है या नहीं, यह तय करने के लिए उत्तर या समय-सीमा की समीक्षा करें।"
                            : "Review a response or deadline to decide whether an appeal is the right next step."}
                        </p>
                      </div>
                      <footer>
                        <button
                          type="button"
                          onClick={() => setSelected(overdueApp || primaryApp)}
                          className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-lg py-gutter-sm bg-light-outline text-light-surface font-label text-label-lg rounded-sm hover:opacity-90"
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">gavel</span>
                          <span>
                            {overdueApp
                              ? isHi ? "प्रथम अपील दायर करें" : "File first appeal"
                              : isHi ? "अपील नियम देखें" : "Inspect appeal rules"}
                          </span>
                        </button>
                      </footer>
                    </article>

                    <button
                      type="button"
                      onClick={() => repliedApp && setSelected(repliedApp)}
                      className="md:col-span-4 text-left bg-acid-lime border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-light-outline transition-colors duration-state-change"
                    >
                      <div className="flex flex-col gap-gutter-sm">
                        <span className="inline-flex items-center gap-1 self-start px-gutter-sm py-0.5 bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-sm rounded-sm">
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">mark_email_read</span>
                          <span>{repliedApp ? (isHi ? "उत्तर तैयार" : "Reply ready") : (isHi ? "अपडेट" : "Updates")}</span>
                        </span>
                        <h3 className="font-headline text-headline-sm text-on-acid-lime">
                          {repliedApp
                            ? isHi ? "अधिकारी का उत्तर पढ़ें" : "Read officer reply"
                            : isHi ? "अभी कोई नया उत्तर नहीं" : "No new replies yet"}
                        </h3>
                        <p className="font-body text-body-md text-on-acid-lime text-pretty">
                          {repliedApp
                            ? `${repliedApp.reference} · ${repliedApp.subject}`
                            : notifications[0]?.message ||
                              (isHi
                                ? "अधिकारी के उत्तर देते ही जवाब और स्थिति परिवर्तन यहां दिखाई देंगे।"
                                : "Replies and status changes will appear here as soon as an officer responds.")}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 font-label text-label-lg text-on-acid-lime min-h-[44px]">
                        <span>
                          {repliedApp
                            ? isHi ? "अभिलेख देखें" : "Inspect records"
                            : isHi ? "सभी प्रकरण देखें" : "View all cases"}
                        </span>
                        <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
                      </span>
                    </button>

                    <Link
                      href="/dashboard/citizen?view=new"
                      className="md:col-span-2 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-md flex flex-col justify-between gap-gutter-md hover:border-light-outline dark:hover:border-dark-outline transition-colors duration-state-change"
                    >
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="inline-flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">edit_document</span>
                          <span>{isHi ? "प्रारूप" : "Draft"}</span>
                        </span>
                        <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                          {isHi ? "नया आरटीआई" : "New RTI"}
                        </h3>
                        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isHi ? "निर्देशित 3-चरणीय आवेदन" : "Guided 3-step filing"}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 font-label text-label-md text-electric-cobalt dark:text-acid-lime min-h-[44px]">
                        <span>{isHi ? "शुरू करें" : "Start"}</span>
                        <span className="material-symbols-outlined text-label-md" aria-hidden="true">arrow_forward</span>
                      </span>
                    </Link>
                  </div>
                </section>
              </>
            )}

            {/* Appeals view */}
            {urlView === "appeals" ? (() => {
              const appealedIds = new Set(appeals.map((ap) => String(ap.applicationId?._id || ap.applicationId || "")));
              const eligibleApps = apps.filter((a) => a.appealEligibility?.eligible && !appealedIds.has(String(a._id)));
              return (
                <section className="flex flex-col gap-section">
                  <header className="flex flex-wrap items-end justify-between gap-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {lang === "hi" ? "धारा 19(1) · प्रथम अपील" : "Section 19(1) · First Appeals"}
                      </span>
                      <h1 className="font-display text-display-md-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                        {lang === "hi" ? "प्रथम अपील और पात्रता" : "First Appeals & eligibility"}
                      </h1>
                    </div>
                  </header>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
                    <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
                      {eligibleApps.map((a) => (
                        <article key={a._id} className="bg-coral border-2 border-light-outline rounded-sm p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
                          <div className="flex items-start justify-between gap-gutter-md">
                            <div className="flex flex-col gap-gutter-xs">
                              <span className="inline-flex items-center gap-1 self-start px-gutter-sm py-0.5 bg-light-outline text-light-surface font-label text-label-sm rounded-sm">
                                <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">warning</span>
                                <span>
                                  {a.deadline?.deemedRefusal
                                    ? isHi ? "अभी पात्र · मानी गई अस्वीकृति" : "Eligible now · Deemed refusal"
                                    : isHi ? "प्रथम अपील के लिए पात्र" : "Eligible for First Appeal"}
                                </span>
                              </span>
                              <p className="font-mono text-mono-md tabular-nums text-on-coral">
                                {a.reference} · {a.department || a.recommendedDepartment || (isHi ? "प्राधिकरण" : "Authority")}
                              </p>
                              <h2 className="font-headline text-headline-md text-on-coral">{a.subject}</h2>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                            <button
                              type="button"
                              onClick={() => setSelected(a)}
                              className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-lg py-gutter-sm bg-light-outline text-light-surface font-label text-label-lg rounded-sm hover:opacity-90"
                            >
                              <span>{lang === "hi" ? "प्रथम अपील दर्ज करें" : "File First Appeal now"}</span>
                              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelected(a)}
                              className="inline-flex items-center min-h-[44px] px-gutter-sm font-label text-label-md text-on-coral underline"
                            >
                              {isHi ? "मूल अनुरोध देखें" : "Inspect original request"}
                            </button>
                          </div>
                        </article>
                      ))}

                      <section className="flex flex-col gap-gutter-md" aria-labelledby="active-appeals-heading">
                        <h2 id="active-appeals-heading" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                          {lang === "hi" ? "दाखिल की गई अपीलें" : "Submitted appeals"}
                        </h2>
                        {appeals.length === 0 ? (
                          <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-xl">
                            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {isHi
                                ? "अभी तक कोई प्रथम अपील दायर नहीं हुई है। प्रथम अपील दायर करने के लिए कोई भी उत्तरित या अवधि-समाप्त आवेदन खोलें।"
                                : "No First Appeals filed yet. Open any replied or overdue application to file a First Appeal."}
                            </p>
                          </div>
                        ) : (
                          <div className="grid gap-gutter-md">
                            {appeals.map((ap) => (
                              <article
                                key={ap._id}
                                className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                                  <div className="flex flex-wrap items-center gap-gutter-sm">
                                    <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-acid-lime text-on-acid-lime font-label text-label-sm rounded-sm">
                                      <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">gavel</span>
                                      <span>{statusLabel(ap.status, lang)}</span>
                                    </span>
                                    <span className="font-mono text-mono-md text-electric-cobalt dark:text-dark-primary">
                                      {ap.reference}
                                    </span>
                                  </div>
                                  {ap.hearingDate && (
                                    <span className="font-mono text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                      {isHi ? "सुनवाई:" : "Hearing:"} {formatDateLocale(ap.hearingDate, lang)}
                                    </span>
                                  )}
                                </div>
                                <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                                  {ap.grounds}
                                </p>
                                {ap.decisionOrder && (
                                  <p className="p-gutter-sm bg-lime-tint text-on-lime-tint border border-light-outline-variant rounded-sm font-body text-body-md">
                                    {ap.decisionOrder}
                                  </p>
                                )}
                              </article>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>

                    <aside className="lg:col-span-4 flex flex-col gap-gutter-md" aria-label="First Appeal rules">
                      <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
                        <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                          {lang === "hi" ? "आप कब अपील कर सकते हैं?" : "When can you appeal?"}
                        </h2>
                        <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <li>{isHi ? "• 30 दिनों के बाद कोई उत्तर नहीं मिला (मानी गई अस्वीकृति)।" : "• No reply received after 30 days (deemed refusal)."}</li>
                          <li>{isHi ? "• अधूरे, भ्रामक या गलत तरीके से अस्वीकृत अभिलेख।" : "• Incomplete, misleading, or wrongly denied records."}</li>
                          <li>{isHi ? "• उत्तर या समय-सीमा के 30 दिनों के भीतर दायर की जानी चाहिए।" : "• Must be filed within 30 days of the reply or deadline."}</li>
                          <li>{isHi ? "• प्रथम अपील के लिए कोई आवेदन शुल्क नहीं है।" : "• Zero application fee for First Appeals."}</li>
                        </ul>
                      </div>
                    </aside>
                  </div>
                </section>
              );
            })() : urlView === "documents" ? (() => {
              const allDocs = apps.flatMap((a) => (a.documents || []).map((doc, idx) => ({ app: a, doc, idx })));
              const q = docSearch.trim().toLowerCase();
              const filteredDocs = q
                ? allDocs.filter(({ app: a, doc }) =>
                    `${doc.originalName || ""} ${a.reference || ""} ${a.subject || ""}`.toLowerCase().includes(q)
                  )
                : allDocs;
              return (
                <section className="flex flex-col gap-section">
                  <header className="flex flex-wrap items-end justify-between gap-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {lang === "hi" ? "जारी किए गए रिकॉर्ड और रसीदें" : "Disclosed records & filing receipts"}
                      </span>
                      <h1 className="font-display text-display-md-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
                        {lang === "hi" ? "दस्तावेज़" : "Documents"}
                      </h1>
                    </div>
                    <div className="relative flex items-center w-full sm:w-80">
                      <span className="material-symbols-outlined absolute left-3 text-light-on-surface-variant pointer-events-none" aria-hidden="true">search</span>
                      <input
                        type="search"
                        value={docSearch}
                        onChange={(e) => setDocSearch(e.target.value)}
                        placeholder={isHi ? "दस्तावेज़ या प्रकरण संख्या खोजें..." : "Search documents or case ID..."}
                        aria-label={isHi ? "दस्तावेज़ खोजें" : "Search documents"}
                        className="min-h-[44px] w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                      />
                    </div>
                  </header>

                  <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm overflow-x-auto">
                    {filteredDocs.length === 0 ? (
                      <p className="p-gutter-lg font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {allDocs.length === 0
                          ? isHi ? "अभी तक कोई सहायक फ़ाइल या अधिकारी अभिलेख अपलोड नहीं हुआ है।" : "No supporting files or officer records uploaded yet."
                          : isHi ? "आपकी खोज से कोई दस्तावेज़ मेल नहीं खाता।" : "No documents match your search."}
                      </p>
                    ) : (
                      <table className="w-full text-left border-collapse min-w-[600px]">
                        <thead>
                          <tr className="border-b-2 border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container">
                            <th className="py-gutter-md px-gutter-lg font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">{isHi ? "दस्तावेज़" : "Document"}</th>
                            <th className="py-gutter-md px-gutter-lg font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">{isHi ? "प्रकरण संदर्भ" : "Case Reference"}</th>
                            <th className="py-gutter-md px-gutter-lg font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">{isHi ? "स्रोत" : "Source"}</th>
                            <th className="py-gutter-md px-gutter-lg font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">{isHi ? "कार्रवाई" : "Action"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                          {filteredDocs.map(({ app: a, doc, idx }) => (
                            <tr key={`${a._id}-${doc._id || idx}`} className="hover:bg-light-surface dark:hover:bg-dark-surface">
                              <td className="py-gutter-md px-gutter-lg">
                                <div className="flex items-center gap-gutter-sm">
                                  <span className="material-symbols-outlined text-electric-cobalt dark:text-dark-primary shrink-0" aria-hidden="true">
                                    {doc.source === "officer" ? "picture_as_pdf" : "receipt_long"}
                                  </span>
                                  <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                                    {doc.originalName}
                                  </span>
                                </div>
                              </td>
                              <td className="py-gutter-md px-gutter-lg font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-dark-primary whitespace-nowrap">
                                {a.reference}
                              </td>
                              <td className="py-gutter-md px-gutter-lg font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {doc.source === "officer" ? t("officerRecord") : t("citizenFile")}
                              </td>
                              <td className="py-gutter-md px-gutter-lg text-right">
                                {(doc._id || doc.gridfsId) && (
                                  <a
                                    href={`/api/applications/${a._id}/documents/${doc._id || doc.gridfsId}`}
                                    download={doc.originalName || undefined}
                                    className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md hover:border-light-outline"
                                  >
                                    <span className="material-symbols-outlined text-label-md" aria-hidden="true">download</span>
                                    <span>{t("download")}</span>
                                  </a>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </section>
              );
            })() : (() => {
              const bucketOf = (a) => {
                if (a.status === "closed") return "closed";
                if (a.deadline?.deemedRefusal || a.appealEligibility?.eligible) return "overdue";
                if (a.officialResponse?.body || a.status === "approved" || a.status === "response_published") return "reply";
                return "review";
              };
              const counts = { all: apps.length, review: 0, reply: 0, overdue: 0, closed: 0 };
              apps.forEach((a) => { counts[bucketOf(a)] += 1; });
              const q = reqSearch.trim().toLowerCase();
              const visibleApps = urlView === "list"
                ? apps.filter((a) => {
                    if (reqFilter !== "all" && bucketOf(a) !== reqFilter) return false;
                    if (!q) return true;
                    return `${a.reference || ""} ${a.subject || ""} ${a.department || ""} ${a.recommendedDepartment || ""}`.toLowerCase().includes(q);
                  })
                : apps;
              const filterTabs = [
                { key: "all", label: isHi ? `सभी (${counts.all})` : `All (${counts.all})` },
                { key: "review", label: isHi ? `समीक्षाधीन (${counts.review})` : `Under review (${counts.review})` },
                { key: "reply", label: isHi ? `उत्तर तैयार (${counts.reply})` : `Reply ready (${counts.reply})` },
                { key: "overdue", label: isHi ? `अपील पात्र (${counts.overdue})` : `Appeal eligible (${counts.overdue})` },
                { key: "closed", label: isHi ? `बंद (${counts.closed})` : `Closed (${counts.closed})` },
              ];
              return (
              /* Compact Request List (journey) or Full Archive Table (list) */
              <section id="all-requests" aria-labelledby="requests-list-heading" className="flex flex-col gap-gutter-md">
                {urlView === "list" ? (
                  <>
                    <header className="flex flex-wrap items-end justify-between gap-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isHi ? `नागरिक अभिलेख · ${apps.length} कुल आवेदन` : `Citizen archive · ${apps.length} total filings`}
                        </span>
                        <h1 id="requests-list-heading" className="font-display text-display-md-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
                          {isHi ? "सभी अनुरोध" : "All requests"}
                        </h1>
                      </div>
                      <div className="relative flex items-center w-full sm:w-72">
                        <span className="material-symbols-outlined absolute left-3 text-light-on-surface-variant pointer-events-none" aria-hidden="true">search</span>
                        <input
                          type="search"
                          value={reqSearch}
                          onChange={(e) => setReqSearch(e.target.value)}
                          placeholder={isHi ? "संदर्भ या विषय खोजें..." : "Search reference or subject..."}
                          aria-label={isHi ? "अनुरोध खोजें" : "Search requests"}
                          className="min-h-[44px] w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                        />
                      </div>
                    </header>

                    <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                      <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label={isHi ? "स्थिति से फ़िल्टर करें" : "Filter by status"}>
                        {filterTabs.map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setReqFilter(tab.key)}
                            className={`min-h-[44px] px-gutter-md font-label text-label-md rounded-sm ${
                              reqFilter === tab.key
                                ? "bg-light-outline text-light-surface dark:bg-dark-outline dark:text-dark-surface"
                                : "bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline"
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                      <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isHi
                          ? `${visibleApps.length} अनुरोध दिखाए जा रहे हैं`
                          : `Showing ${visibleApps.length} ${visibleApps.length === 1 ? "request" : "requests"}`}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-wrap items-baseline justify-between gap-gutter-md">
                    <div className="flex items-center gap-gutter-sm">
                      <h2 id="requests-list-heading" className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                        {isHi ? "सभी अनुरोध" : "All requests"}
                      </h2>
                      <span className="px-gutter-sm py-0.5 bg-light-surface-container dark:bg-dark-surface-container font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant rounded-sm">
                        {apps.length}
                      </span>
                    </div>
                    <Link
                      href="/dashboard/citizen?view=new"
                      className="inline-flex items-center gap-1 min-h-[44px] font-label text-label-lg text-electric-cobalt dark:text-acid-lime hover:underline"
                    >
                      <span>{isHi ? "एक और अनुरोध दर्ज करें" : "File another request"}</span>
                      <span className="material-symbols-outlined text-label-lg" aria-hidden="true">add</span>
                    </Link>
                  </div>
                )}

                <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead>
                      <tr className="border-b-2 border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container">
                        <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          {t("referenceLabel")}
                        </th>
                        <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          {isHi ? "विषय व विभाग" : "Subject & Department"}
                        </th>
                        <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          {t("statusLabelText")}
                        </th>
                        <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface dark:text-dark-on-surface text-right">
                          {isHi ? "समय-सीमा" : "Deadline"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                      {visibleApps.map((a) => {
                        const timing = computeCaseTiming(a);
                        return (
                          <tr
                            key={a._id}
                            onClick={() => setSelected(a)}
                            className="cursor-pointer hover:bg-light-surface dark:hover:bg-dark-surface transition-colors duration-state-change"
                          >
                            <td className="px-gutter-md py-gutter-md align-middle">
                              <button
                                type="button"
                                onClick={() => setSelected(a)}
                                className="font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-acid-lime hover:underline text-left"
                              >
                                {a.reference}
                              </button>
                            </td>
                            <td className="px-gutter-md py-gutter-md align-middle">
                              <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                                {a.subject}
                              </p>
                              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {a.department || a.recommendedDepartment || t("deptPending")}
                              </p>
                            </td>
                            <td className="px-gutter-md py-gutter-md align-middle">
                              <StatusBadge app={a} lang={lang} />
                            </td>
                            <td className="px-gutter-md py-gutter-md align-middle text-right font-mono text-mono-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                              {a.deadline?.completed
                                ? t("closed") || (isHi ? "बंद" : "Closed")
                                : timing.overdueDays > 0
                                ? isHi ? `${timing.overdueDays} दिन शेष समाप्त` : `${timing.overdueDays}d overdue`
                                : isHi ? `${timing.remainingDays} दिन शेष` : `${timing.remainingDays}d left`}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
              );
            })()}
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}

/* SCR-008: New Request Guided Wizard */
function NewRequestView({
  subject,
  setSubject,
  body,
  setBody,
  mobile,
  setMobile,
  lifeOrLibertyRequested,
  setLifeOrLibertyRequested,
  lifeOrLibertyReason,
  setLifeOrLibertyReason,
  bplClaimed,
  setBplClaimed,
  bplCardNumber,
  setBplCardNumber,
  assist,
  assistLoading,
  assistNotice,
  setAssist,
  runAssist,
  onSubmit,
  notice,
  lang,
  t,
}) {
  const isHi = lang === "hi";
  return (
    <div className="motion-view-enter flex flex-col gap-section max-w-5xl">
      <header className="flex flex-col gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          <Link
            href="/dashboard/citizen"
            className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface min-h-[44px]"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_back</span>
            <span>{isHi ? "अवलोकन पर लौटें" : "Back to Overview"}</span>
          </Link>
          <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isHi ? "निर्देशित आवेदन" : "Guided Filing"}
          </span>
        </div>

        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
          {isHi ? "अपना आरटीआई अनुरोध तैयार करें" : "Draft your RTI request"}
        </h1>

        <ol className="grid grid-cols-3 gap-gutter-sm" aria-label={isHi ? "आवेदन के चरण" : "Filing steps"}>
          <li className="p-gutter-sm bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">check_circle</span>
            <span className="font-label text-label-sm">{isHi ? "1. प्राधिकरण" : "1. Authority"}</span>
          </li>
          <li className="p-gutter-sm bg-cobalt-tint text-on-cobalt-tint border-2 border-electric-cobalt rounded-sm flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">edit_note</span>
            <span className="font-label text-label-sm">{isHi ? "2. अभिलेख" : "2. Records"}</span>
          </li>
          <li className="p-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">receipt_long</span>
            <span className="font-label text-label-sm">{isHi ? "3. शुल्क व जमा" : "3. Fee & file"}</span>
          </li>
        </ol>
      </header>

      {notice && (
        <div role="alert" className="px-gutter-md py-gutter-sm bg-coral text-on-coral border border-light-outline-variant rounded-sm font-label text-label-md">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <form
          onSubmit={onSubmit}
          className="lg:col-span-8 bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-xl flex flex-col gap-gutter-lg"
        >
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-electric-cobalt dark:text-dark-primary">
              {isHi ? "धारा 6(1) सूचना का अधिकार अधिनियम" : "Section 6(1) Right to Information Act"}
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "आप किन विशिष्ट अभिलेखों का निरीक्षण करना चाहते हैं?" : "Which specific records do you want to inspect?"}
            </h2>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "विषय पंक्ति (संक्षिप्त शीर्षक, न्यूनतम 10 अक्षर)" : "Subject line (short title, min 10 chars)"}
            </span>
            <input
              type="text"
              name="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              minLength={10}
              maxLength={180}
              required
              placeholder={isHi ? "स्टेशन रोड मरम्मत चालान और गुणवत्ता निरीक्षण" : "Station Road resurfacing invoices & quality inspection"}
              className="min-h-[44px] w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "बिंदुवार प्रश्न (न्यूनतम 30 अक्षर)" : "Itemised questions (min 30 chars)"}
            </span>
            <textarea
              name="body"
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              minLength={30}
              maxLength={12000}
              required
              placeholder={isHi ? "1. ठेकेदार के कार्य आदेश और अंतिम बिल की प्रमाणित प्रति..." : "1. Certified copy of the contractor work order and final bill..."}
              className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "मोबाइल नंबर (वैकल्पिक, 10 अंक)" : "Mobile number (optional, 10 digits)"}
            </span>
            <input
              type="text"
              name="mobile"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              inputMode="numeric"
              pattern="[6-9][0-9]{9}"
              maxLength={10}
              placeholder="9876543210"
              className="min-h-[44px] w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-mono text-mono-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
            />
          </label>

          {/* AI Assist Panel */}
          <div className="p-gutter-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {t("aiAssistTitle")}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t("aiAssistSub")}
                </p>
              </div>
              <button
                type="button"
                onClick={runAssist}
                disabled={assistLoading || subject.trim().length < 10 || body.trim().length < 30}
                className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm font-label text-label-md hover:bg-light-surface-container disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">auto_awesome</span>
                <span>{assistLoading ? t("checking") : t("getAiSuggestions")}</span>
              </button>
            </div>
            {assistNotice && <p className="font-label text-label-sm text-on-coral">{assistNotice}</p>}
            {assist?.available && (
              <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-sm">
                {assist.rewrite && (
                  <div className="p-gutter-sm bg-acid-lime text-on-acid-lime rounded-sm border border-light-outline-variant">
                    <p className="font-label text-label-sm uppercase">{t("advisoryRewrite")}</p>
                    <p className="font-label text-label-md mt-1">{assist.rewrite.subject}</p>
                    <p className="font-body text-body-md mt-1 whitespace-pre-wrap">{assist.rewrite.body}</p>
                    <div className="flex gap-gutter-sm mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSubject(assist.rewrite.subject);
                          setBody(assist.rewrite.body);
                        }}
                        className="px-gutter-sm py-1 bg-light-outline text-light-surface rounded-sm font-label text-label-sm"
                      >
                        {t("useRewrite")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAssist((prev) => (prev ? { ...prev, rewrite: null } : null))}
                        className="font-label text-label-sm underline"
                      >
                        {t("keepOriginal")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Life or Liberty (48h) */}
          <div className="p-gutter-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex flex-col gap-gutter-sm">
            <label className="inline-flex items-center gap-gutter-sm min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={lifeOrLibertyRequested}
                onChange={(e) => setLifeOrLibertyRequested(e.target.checked)}
                className="rounded-sm border-2 border-light-outline-variant text-electric-cobalt focus:ring-electric-cobalt"
              />
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                {t("lifeLibertyLabel")}
              </span>
            </label>
            {lifeOrLibertyRequested && (
              <textarea
                rows={2}
                value={lifeOrLibertyReason}
                onChange={(e) => setLifeOrLibertyReason(e.target.value)}
                maxLength={500}
                placeholder={t("lifeLibertyReasonPlaceholder")}
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant rounded-sm font-body text-body-md"
              />
            )}
          </div>

          {/* Fee & BPL Exemption */}
          <div className="p-gutter-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "आवेदन शुल्क: ₹10" : "Application fee: ₹10"}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isHi ? "वैध BPL कार्ड होने पर शुल्क से छूट (धारा 7(5))" : "Exempt if holding a valid BPL card (Section 7(5))"}
                </p>
              </div>
              <label className="inline-flex items-center gap-gutter-sm min-h-[44px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={bplClaimed}
                  onChange={(e) => setBplClaimed(e.target.checked)}
                  className="rounded-sm border-2 border-light-outline-variant text-electric-cobalt focus:ring-electric-cobalt"
                />
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "BPL छूट का दावा करें" : "Claim BPL exemption"}
                </span>
              </label>
            </div>
            {bplClaimed && (
              <input
                type="text"
                value={bplCardNumber}
                onChange={(e) => setBplCardNumber(e.target.value)}
                maxLength={80}
                placeholder={isHi ? "BPL कार्ड संख्या" : "BPL Card Number"}
                className="min-h-[44px] w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant rounded-sm font-mono text-mono-md"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <Link
              href="/dashboard/citizen"
              className="inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline dark:border-dark-outline font-label text-label-lg rounded-sm hover:bg-light-surface-container"
            >
              {isHi ? "रद्द करें" : "Cancel"}
            </Link>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-xl py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90"
            >
              <span>{isHi ? "समीक्षा करें व जमा करें" : "Review & file"}</span>
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span>
            </button>
          </div>
        </form>

        {/* Right 4 Cols: Editorial Coaching */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-md" aria-label={isHi ? "लेखन सुझाव" : "Writing tips"}>
          <div className="bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined shrink-0" aria-hidden="true">tips_and_updates</span>
              <h2 className="font-headline text-headline-sm">{isHi ? "प्रत्येक अनुरोध को विशिष्ट बनाएं" : "Make each request specific"}</h2>
            </div>
            <p className="font-body text-body-md text-pretty">
              {isHi
                ? "ऐसे अभिलेखों पर ध्यान केंद्रित करें जिन्हें कार्यालय खोज सके: बिल, माप पुस्तिकाएं, दिनांकित पत्राचार या फ़ाइल टिप्पणियां।"
                : "Focus on records an office can locate: bills, measurement books, dated correspondence, or file notings."}
            </p>
          </div>

          <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-xs">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi ? "अत्यावश्यक मामले" : "Urgent cases"}
            </p>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
              {isHi
                ? "यदि अभिलेख जीवन या व्यक्तिगत स्वतंत्रता से संबंधित है (जैसे राशन इनकार, हिरासत, तत्काल चिकित्सा), तो 48-घंटे की अवधि के लिए धारा 7(1) चिह्नित करें।"
                : "If the record concerns life or personal liberty (e.g. ration denial, custody, urgent medical care), mark Section 7(1) for a 48-hour clock."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* SCR-009: Request Detail */
function RequestDetailView({ app, appeal, notice, onBack, onAppealCreated, onUpload, lang, t }) {
  const isHi = lang === "hi";
  const [appealGrounds, setAppealGrounds] = useState("");
  const [appealLateCause, setAppealLateCause] = useState("");
  const [appealError, setAppealError] = useState("");
  const [copied, setCopied] = useState(false);

  const timing = computeCaseTiming(app);
  const docs = app.documents || [];
  const dl = app.deadline;

  const submitAppeal = async (e) => {
    e.preventDefault();
    setAppealError("");
    try {
      const r = await fetch("/api/appeals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId: app._id,
          grounds: appealGrounds,
          lateCause: appealLateCause || undefined,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setAppealError(translateApiMessage(d.error || "Could not file appeal", lang));
      setAppealGrounds("");
      setAppealLateCause("");
      onAppealCreated?.();
    } catch {
      setAppealError(translateApiMessage("Could not file appeal", lang));
    }
  };

  const copyTrackLink = () => {
    const url = `${window.location.origin}/track?ref=${encodeURIComponent(app.reference)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="motion-view-enter flex flex-col gap-section max-w-6xl">
      <header className="flex flex-col gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 self-start font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface min-h-[44px]"
        >
          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_back</span>
          <span>{isHi ? "अवलोकन पर लौटें" : "Back to Overview"}</span>
        </button>

        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <StatusBadge app={app} lang={lang} />
              <span className="font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-dark-primary">
                {app.reference}
              </span>
            </div>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              {app.subject}
            </h1>
          </div>

          <div className="text-right shrink-0">
            <span className="font-display text-display-md-mobile md:text-display-md tabular-nums text-light-on-surface dark:text-dark-on-surface leading-none">
              {timing.remainingDays}
            </span>
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi ? "दिन शेष" : "days left"}
            </p>
          </div>
        </div>

        <CaseLine app={app} />
      </header>

      {notice && (
        <div role="status" className="px-gutter-md py-gutter-sm bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm font-label text-label-md">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "आपने क्या मांगा है" : "What you asked for"}
            </h2>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface whitespace-pre-wrap text-pretty">
              {app.body}
            </p>
          </section>

          {app.officialResponse?.body && (
            <section className="bg-lime-tint text-on-lime-tint border-2 border-light-outline rounded-sm p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md">{t("officialResponse")}</h2>
                <a
                  href={`/api/applications/${app._id}/response/pdf?lang=${lang}`}
                  className="motion-download-link inline-flex items-center gap-1 min-h-[44px] px-gutter-md py-gutter-xs bg-light-outline text-light-surface font-label text-label-md rounded-sm hover:opacity-90"
                >
                  <span className="motion-download-icon material-symbols-outlined text-label-md" aria-hidden="true">download</span>
                  <span>{t("downloadPdf")}</span>
                </a>
              </div>
              <p className="font-body text-body-md whitespace-pre-wrap">{app.officialResponse.body}</p>
              {app.pioDecision?.outcome && (
                <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-1 font-label text-label-sm">
                  <p>{t("decisionOutcome")} {outcomeLabel(app.pioDecision.outcome, lang)}</p>
                  {app.pioDecision.decidingOfficerName && (
                    <p>{t("decidingOfficer")} {app.pioDecision.decidingOfficerName}</p>
                  )}
                </div>
              )}
            </section>
          )}

          <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {t("supportingDocuments")}
              </h2>
              <label className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md py-gutter-xs border-2 border-light-outline dark:border-dark-outline rounded-sm font-label text-label-md cursor-pointer hover:bg-light-surface-container">
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">upload_file</span>
                <span>{t("addSupportingDoc")}</span>
                <input
                  className="hidden"
                  type="file"
                  accept=".pdf,image/png,image/jpeg"
                  onChange={(e) => onUpload(e, app._id)}
                />
              </label>
            </div>
            {docs.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isHi ? "अभी तक कोई दस्तावेज़ संलग्न नहीं किया गया है।" : "No documents attached yet."}
              </p>
            ) : (
              <ul className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {docs.map((doc, idx) => {
                  const docId = doc._id || doc.gridfsId;
                  return (
                    <li key={docId || idx} className="py-gutter-sm flex items-center justify-between gap-gutter-sm">
                      <div>
                        <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          {doc.originalName}
                        </p>
                        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {doc.source === "officer" ? t("officerRecord") : t("citizenFile")}
                        </p>
                      </div>
                      {docId && (
                        <a
                          href={`/api/applications/${app._id}/documents/${docId}`}
                          download={doc.originalName || undefined}
                          className="motion-download-link font-label text-label-md text-electric-cobalt dark:text-dark-primary hover:underline"
                        >
                          <span className="motion-download-icon material-symbols-outlined text-label-md" aria-hidden="true">download</span>
                          <span>{t("download")}</span>
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "प्रकरण लॉग" : "Case log"}
            </h2>
            <ul className="flex flex-col gap-gutter-md divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {(app.timeline || []).map((tItem, i) => (
                <li key={i} className="pt-gutter-sm first:pt-0 flex items-baseline justify-between gap-gutter-md">
                  <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {translateTimelineMessage(tItem.message, lang)}
                  </p>
                  <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant shrink-0">
                    {formatDateLocale(tItem.at, lang, true)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {appeal ? (
            <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-xl flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-mono-md text-electric-cobalt">{appeal.reference}</span>
                <span className="px-gutter-sm py-0.5 bg-cobalt-tint text-on-cobalt-tint font-label text-label-sm rounded-sm">
                  {statusLabel(appeal.status, lang)}
                </span>
              </div>
              <h2 className="font-headline text-headline-md">{t("firstAppealTitle")}</h2>
              <p className="font-body text-body-md">{appeal.grounds}</p>
              {appeal.decision?.orderText && (
                <div className="p-gutter-md bg-acid-lime text-on-acid-lime rounded-sm">
                  <p className="font-label text-label-sm uppercase">
                    {t("issuedOrderTitle")} ({outcomeLabel(appeal.decision.outcome, lang)})
                  </p>
                  <p className="font-body text-body-md mt-1 whitespace-pre-wrap">{appeal.decision.orderText}</p>
                </div>
              )}
            </section>
          ) : (app.officialResponse?.body || dl?.deemedRefusal) ? (
            <form
              onSubmit={submitAppeal}
              className="bg-coral border border-light-outline-variant rounded-sm p-gutter-xl flex flex-col gap-gutter-md"
            >
              <h2 className="font-headline text-headline-md text-on-coral">{t("fileFirstAppeal")}</h2>
              <p className="font-body text-body-md text-on-coral">{t("fileAppealSub")}</p>
              {appealError && <p className="font-label text-label-md text-on-coral">{appealError}</p>}
              <textarea
                rows={4}
                value={appealGrounds}
                onChange={(e) => setAppealGrounds(e.target.value)}
                minLength={15}
                required
                placeholder={t("appealGroundsPlaceholder")}
                className="w-full p-gutter-md bg-light-surface-container-low text-light-on-surface border border-light-outline-variant rounded-sm font-body text-body-md"
              />
              <input
                type="text"
                value={appealLateCause}
                onChange={(e) => setAppealLateCause(e.target.value)}
                placeholder={t("appealLateCausePlaceholder")}
                className="min-h-[44px] w-full px-gutter-md bg-light-surface-container-low text-light-on-surface border border-light-outline-variant rounded-sm font-body text-body-md"
              />
              <button
                type="submit"
                className="self-start inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm bg-light-outline text-light-surface font-label text-label-lg rounded-sm"
              >
                {t("submitAppeal")}
              </button>
            </form>
          ) : null}
        </div>

        {/* Right 4 Cols: Authority Details */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg" aria-label="Case actions">
          <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "प्राधिकरण विवरण" : "Authority details"}
            </h2>
            <dl className="flex flex-col gap-gutter-sm">
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isHi ? "सार्वजनिक प्राधिकरण / विभाग" : "Public Authority / Department"}
                </dt>
                <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {app.department || app.recommendedDepartment || (isHi ? "आवंटन लंबित" : "Pending assignment")}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isHi ? "वैधानिक अवधि" : "Statutory Window"}
                </dt>
                <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {dl?.dueAt
                    ? `${t("duePrefix")} ${formatDateLocale(dl.dueAt, lang)}`
                    : isHi ? "30-दिवसीय वैधानिक अवधि" : "30-day statutory clock"}
                </dd>
              </div>
              {app.lifeOrLiberty?.requested && (
                <div>
                  <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isHi ? "जीवन या स्वतंत्रता (48 घंटे)" : "Life or Liberty (48h)"}
                  </dt>
                  <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {decisionStatusLabel(app.lifeOrLiberty.decision, lang)}
                  </dd>
                </div>
              )}
            </dl>
            <button
              type="button"
              onClick={copyTrackLink}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] w-full px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline dark:border-dark-outline font-label text-label-lg rounded-sm hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">share</span>
              <span>
                {copied
                  ? isHi ? "ट्रैकिंग लिंक कॉपी हो गया" : "Copied tracking link"
                  : isHi ? "सार्वजनिक ट्रैकिंग लिंक कॉपी करें" : "Copy public tracking link"}
              </span>
            </button>
          </div>

          <div className="bg-coral border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined shrink-0 text-on-coral" aria-hidden="true">gavel</span>
              <h2 className="font-headline text-headline-sm text-on-coral">
                {isHi ? "प्रथम अपील अवधि" : "First Appeal window"}
              </h2>
            </div>
            <p className="font-body text-body-md text-on-coral text-pretty">
              {isHi
                ? "पूर्ण उत्तर अपलोड न होने पर दिन 31 से, या उत्तर मिलने के 30 दिनों के भीतर खुलती है। शुल्क शून्य।"
                : "Opens on Day 31 if no complete reply is uploaded, or within 30 days of receiving a reply. Zero fee."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* SCR-005: Officer Desk */
function OfficerDeskView({
  user,
  apps,
  scope,
  selected,
  onSelect,
  authorities,
  departments,
  notice,
  onAction,
  onUpload,
  lang,
  t,
}) {
  const isHi = lang === "hi";
  const [railOpen, setRailOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [decOutcome, setDecOutcome] = useState("full_disclosure");
  const [decClauses, setDecClauses] = useState([]);
  const [decFacts, setDecFacts] = useState("");
  const [decReasons, setDecReasons] = useState("");
  const [decPublicInterest, setDecPublicInterest] = useState("");
  const [decSeverability, setDecSeverability] = useState("");
  const [includedIds, setIncludedIds] = useState([]);

  // Procedural rail states
  const [lolReason, setLolReason] = useState("");
  const [feeAmount, setFeeAmount] = useState("");
  const [feeNote, setFeeNote] = useState("");
  const [transferAuthId, setTransferAuthId] = useState("");
  const [transferDeptId, setTransferDeptId] = useState("");
  const [transferReason, setTransferReason] = useState("");
  const [transferFeedback, setTransferFeedback] = useState("");
  const [transferBusy, setTransferBusy] = useState(false);
  const [tpName, setTpName] = useState("");
  const [tpReason, setTpReason] = useState("");
  const [tpRep, setTpRep] = useState("");
  const [tpConsent, setTpConsent] = useState(false);

  const filteredApps = useMemo(() => {
    if (scope === "urgent") {
      return apps.filter((a) => {
        if (a.status === "closed" || a.deadline?.completed) return false;
        const timing = computeCaseTiming(a);
        return Boolean(a.lifeOrLiberty?.requested || a.deadline?.deemedRefusal || timing.remainingDays <= 14);
      });
    }
    if (scope === "paused") return apps.filter((a) => a.deadline?.isPaused);
    if (scope === "transferred") return apps.filter((a) => Boolean(a.transfer?.transferredAt));
    if (scope === "closed") return apps.filter((a) => a.status === "closed" || a.status === "response_published");
    return apps;
  }, [apps, scope]);

  const active =
    (selected && filteredApps.some((a) => a._id === selected._id) ? selected : null) ||
    filteredApps[0] ||
    null;

  useEffect(() => {
    if (active) {
      setDraft(active.ai?.draft
        ? fillDraftPlaceholders(active.ai.draft, active, user, lang)
        : active.officialResponse?.body || "");
      setIncludedIds([]);
    }
  }, [active?._id, active?.ai?.draft]);

  const toggleClause = (code) =>
    setDecClauses((prev) => (prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]));
  const toggleInclude = (docId) =>
    setIncludedIds((prev) => (prev.includes(docId) ? prev.filter((x) => x !== docId) : [...prev, docId]));

  const filteredDepts = (departments || []).filter((d) => String(d.authority) === String(transferAuthId));
  const hasOpenPause = (active?.feePauses || []).some((p) => p.noticeAt && !p.paidAt);
  const officerDocs = (active?.documents || []).filter((d) => d.source === "officer");

  return (
    <div className="motion-view-enter flex flex-col lg:flex-row gap-gutter-xl items-start">
      <div className="flex-1 min-w-0 w-full flex flex-col gap-gutter-xl">
        {/* Top Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <span className={`font-label text-label-sm uppercase tracking-wider ${scope === "urgent" ? "text-on-coral" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`}>
              {scope === "urgent"
                ? isHi ? "प्राथमिकता वैधानिक समय-सीमाएं" : "Priority statutory deadlines"
                : scope === "paused"
                  ? isHi ? "वैधानिक घड़ी विराम पर · धारा 7(3) व धारा 11" : "Statutory clock tolled · Section 7(3) & Section 11"
                  : scope === "transferred"
                    ? isHi ? "धारा 6(3) अंतर-प्राधिकरण स्थानांतरण" : "Section 6(3) inter-authority transfers"
                    : scope === "closed"
                      ? isHi ? "पूर्ण व अभिलेखित प्रकरण" : "Completed & archived cases"
                      : isHi ? "PIO कार्यक्षेत्र" : "PIO Workbench"}
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface dark:text-dark-on-surface">
                {scope === "urgent"
                  ? isHi ? "अत्यावश्यक कतार" : "Urgent queue"
                  : scope === "paused"
                    ? isHi ? "विराम पर प्रकरण" : "Paused cases"
                    : scope === "transferred"
                      ? isHi ? "स्थानांतरित प्रकरण" : "Transferred cases"
                      : scope === "closed"
                        ? isHi ? "बंद प्रकरण" : "Closed cases"
                        : isHi ? "मेरी कतार" : "My queue"}
              </h1>
              <span className={`inline-flex items-center gap-1 px-gutter-sm py-0.5 font-label text-label-sm rounded-sm ${scope === "urgent" ? "bg-coral text-on-coral" : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"}`}>
                {filteredApps.length} {isHi ? "प्रकरण" : filteredApps.length === 1 ? "case" : "cases"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRailOpen((v) => !v)}
            aria-expanded={railOpen}
            className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md hover:border-light-outline"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">tune</span>
            <span>
              {railOpen
                ? isHi ? "प्रक्रिया उपकरण छिपाएं" : "Hide procedural tools"
                : isHi ? "प्रक्रिया उपकरण (7)" : "Procedural tools (7)"}
            </span>
          </button>
        </div>

        {notice && (
          <div role="status" className="px-gutter-md py-gutter-sm bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm font-label text-label-md">
            {notice}
          </div>
        )}

        {!active ? (
          <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant rounded-sm p-gutter-xl">
            <p className="font-body text-body-md text-light-on-surface-variant">{isHi ? "इस कतार में कोई प्रकरण नहीं है।" : "No cases in this queue."}</p>
          </div>
        ) : (
          <>
            <header className="flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <StatusBadge app={active} lang={lang} />
                <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {active.reference}
                </span>
              </div>
              <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface dark:text-dark-on-surface text-balance max-w-3xl">
                {active.subject}
              </h1>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              {/* Case Queue (4 cols) */}
              <section
                aria-label="Assigned case queue"
                className="lg:col-span-4 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm overflow-hidden flex flex-col"
              >
                <div className="px-gutter-md py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
                  <div>
                    <h2 className="font-headline text-headline-sm">{isHi ? "प्रकरण कतार" : "Case queue"}</h2>
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      {isHi ? "समय-सीमा के अनुसार क्रमबद्ध" : "Grouped by deadline"}
                    </p>
                  </div>
                  <span className="font-mono text-label-sm tabular-nums px-2 py-0.5 bg-light-surface-container dark:bg-dark-surface-container rounded-sm">
                    {filteredApps.length}
                  </span>
                </div>
                <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant max-h-[540px] overflow-y-auto">
                  {filteredApps.map((item) => {
                    const timing = computeCaseTiming(item);
                    const isCurrent = item._id === active._id;
                    return (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => onSelect(item)}
                        aria-current={isCurrent ? "true" : undefined}
                        className={`text-left w-full px-gutter-md py-gutter-md flex flex-col gap-gutter-xs transition-colors duration-state-change ${
                          isCurrent
                            ? "bg-cobalt-tint dark:bg-dark-surface-container-high border-l-4 border-electric-cobalt"
                            : "hover:bg-light-surface dark:hover:bg-dark-surface"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-gutter-xs">
                          <span className="font-mono text-label-sm tabular-nums text-electric-cobalt dark:text-dark-primary">
                            {item.reference}
                          </span>
                          <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant">
                            {item.deadline?.completed
                              ? t("closed")
                              : timing.overdueDays > 0
                              ? isHi ? `${timing.overdueDays} दिन अवधि समाप्त` : `${timing.overdueDays}d overdue`
                              : isHi ? `${timing.remainingDays} दिन शेष` : `${timing.remainingDays}d left`}
                          </span>
                        </div>
                        <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                          {item.subject}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Active Case & Draft Editor (8 cols) */}
              <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
                <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg flex flex-col gap-gutter-lg">
                  <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
                    <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isHi ? "दायर:" : "Filed"} {formatDateLocale(active.createdAt, lang)} · {active.bpl?.claimed ? (isHi ? "BPL दावा" : "BPL claimed") : (isHi ? "शुल्क: ₹10" : "Fee: ₹10")}
                    </p>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {isHi ? "धारा 6(1) आरटीआई अधिनियम" : "Section 6(1) RTI Act"}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface whitespace-pre-wrap">
                    {active.body}
                  </p>
                  <CaseLine app={active} />

                  <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h2 className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        {t("supportingDocuments")}
                      </h2>
                      <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant">
                        {(active.documents || []).length}
                      </span>
                    </div>
                    {(active.documents || []).length === 0 ? (
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {isHi ? "अभी तक कोई दस्तावेज़ संलग्न नहीं किया गया है।" : "No documents attached to this application yet."}
                      </p>
                    ) : (
                      <ul className="flex flex-col gap-gutter-xs">
                        {(active.documents || []).map((doc, idx) => {
                          const docId = String(doc._id || doc.gridfsId || "");
                          const sourceLabel =
                            doc.source === "officer"
                              ? isHi ? "अधिकारी" : "Officer"
                              : doc.source === "admin"
                              ? isHi ? "प्रशासक" : "Admin"
                              : isHi ? "नागरिक" : "Citizen";
                          return (
                            <li
                              key={docId || `${doc.originalName || "doc"}-${idx}`}
                              className="flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-sm py-gutter-xs bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm"
                            >
                              <div className="flex items-center gap-gutter-xs min-w-0">
                                <span className="px-1.5 py-0.5 rounded-sm bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm shrink-0">
                                  {sourceLabel}
                                </span>
                                <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                                  {doc.originalName || "Document"}
                                </span>
                              </div>
                              {docId && (
                                <a
                                  href={`/api/applications/${active._id}/documents/${docId}`}
                                  className="motion-download-link inline-flex items-center gap-1 min-h-[36px] px-gutter-sm border border-light-outline-variant rounded-sm font-label text-label-sm hover:border-light-outline shrink-0"
                                >
                                  <span className="motion-download-icon material-symbols-outlined text-label-md" aria-hidden="true">download</span>
                                  <span>{isHi ? "डाउनलोड" : "Download"}</span>
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </section>

                {/* Draft Editor */}
                <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-lg">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <h2 className="font-headline text-headline-sm">{isHi ? "आधिकारिक उत्तर प्रारूप" : "Official response draft"}</h2>
                    {!active.officialResponse?.body && (
                      <button
                        type="button"
                        onClick={() => onAction(active._id, draft ? "draft-regenerate" : "draft")}
                        className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md py-gutter-xs bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant rounded-sm font-label text-label-md hover:border-light-outline"
                      >
                        <span className="material-symbols-outlined text-label-lg" aria-hidden="true">auto_awesome</span>
                        <span>{draft ? t("regenerate") : t("generateDraft")}</span>
                      </button>
                    )}
                  </div>

                  {!active.officialResponse?.body && (
                    <fieldset className="flex flex-col gap-gutter-xs">
                      <legend className="font-label text-label-md mb-gutter-xs">{isHi ? "निर्णय परिणाम" : "Decision outcome"}</legend>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                        {[
                          ["full_disclosure", isHi ? "पूर्ण प्रकटीकरण" : "Full disclosure"],
                          ["partial_disclosure", isHi ? "आंशिक (धारा 10)" : "Partial (Section 10)"],
                          ["refusal", isHi ? "अस्वीकृति (धारा 8/9)" : "Refusal (Secs 8/9)"],
                        ].map(([val, lbl]) => (
                          <label
                            key={val}
                            className={`flex items-center gap-gutter-xs min-h-[44px] px-gutter-sm py-gutter-xs border rounded-sm cursor-pointer ${
                              decOutcome === val
                                ? "border-2 border-electric-cobalt bg-cobalt-tint dark:bg-dark-surface-container-high"
                                : "border-light-outline-variant"
                            }`}
                          >
                            <input
                              type="radio"
                              name="outcome"
                              value={val}
                              checked={decOutcome === val}
                              onChange={() => setDecOutcome(val)}
                              className="text-electric-cobalt focus:ring-electric-cobalt"
                            />
                            <span className="font-label text-label-md">{lbl}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md">{isHi ? "उत्तर पाठ" : "Response text"}</span>
                    <textarea
                      rows={6}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={isHi ? "आधिकारिक PIO उत्तर लिखें (न्यूनतम 30 अक्षर)" : "Write official PIO response (min 30 chars)"}
                      className="w-full p-gutter-md bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                    />
                  </label>

                  {!active.officialResponse?.body && (
                    <div className="bg-coral border border-light-outline-variant rounded-sm p-gutter-md flex flex-col gap-gutter-md">
                      <h3 className="font-headline text-headline-sm text-on-coral">
                        {isHi ? "वैधानिक निर्णय रिकॉर्ड" : "Statutory decision record"}
                      </h3>
                      {decOutcome !== "full_disclosure" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                          {EXEMPTION_CLAUSES.map((c) => (
                            <label
                              key={c.code}
                              className="flex items-center gap-gutter-xs min-h-[44px] px-gutter-sm bg-light-surface-container-low rounded-sm border border-light-outline-variant cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={decClauses.includes(c.code)}
                                onChange={() => toggleClause(c.code)}
                              />
                              <span className="font-label text-label-sm text-light-on-surface">{c.code}</span>
                            </label>
                          ))}
                        </div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                        <input
                          type="text"
                          value={decFacts}
                          onChange={(e) => setDecFacts(e.target.value)}
                          placeholder={isHi ? "सहायक तथ्य (न्यूनतम 10 अक्षर)" : "Supporting facts (min 10 chars)"}
                          className="min-h-[44px] w-full px-gutter-sm bg-light-surface-container-low text-light-on-surface border border-light-outline-variant rounded-sm font-body text-body-md"
                        />
                        <input
                          type="text"
                          value={decReasons}
                          onChange={(e) => setDecReasons(e.target.value)}
                          placeholder={isHi ? "निर्णय के कारण (न्यूनतम 15 अक्षर)" : "Decision reasons (min 15 chars)"}
                          className="min-h-[44px] w-full px-gutter-sm bg-light-surface-container-low text-light-on-surface border border-light-outline-variant rounded-sm font-body text-body-md"
                        />
                        {decOutcome !== "full_disclosure" && (
                          <>
                            <input
                              type="text"
                              value={decPublicInterest}
                              onChange={(e) => setDecPublicInterest(e.target.value)}
                              placeholder={isHi ? "जनहित विश्लेषण (धारा 8(2))" : "Public-interest analysis (Section 8(2))"}
                              className="min-h-[44px] w-full px-gutter-sm bg-light-surface-container-low text-light-on-surface border border-light-outline-variant rounded-sm font-body text-body-md"
                            />
                            <input
                              type="text"
                              value={decSeverability}
                              onChange={(e) => setDecSeverability(e.target.value)}
                              placeholder={isHi ? "पृथक्करणीयता नोट (धारा 10)" : "Severability note (Section 10)"}
                              className="min-h-[44px] w-full px-gutter-sm bg-light-surface-container-low text-light-on-surface border border-light-outline-variant rounded-sm font-body text-body-md"
                            />
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {officerDocs.length > 0 && !active.officialResponse?.body && (
                    <div className="p-gutter-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant rounded-sm">
                      <p className="font-label text-label-sm mb-2">{t("includedInReply")}</p>
                      <div className="flex flex-wrap gap-gutter-sm">
                        {officerDocs.map((doc) => {
                          const docId = String(doc._id || doc.gridfsId || "");
                          if (!docId) return null;
                          return (
                            <label key={docId} className="inline-flex items-center gap-1 font-label text-label-sm">
                              <input
                                type="checkbox"
                                checked={includedIds.includes(docId)}
                                onChange={() => toggleInclude(docId)}
                              />
                              <span>{doc.originalName}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                    {!active.officialResponse?.body ? (
                      <button
                        type="button"
                        onClick={() =>
                          onAction(active._id, "approve", draft, includedIds, {
                            outcome: decOutcome,
                            exemptionClauses: decClauses,
                            supportingFacts: decFacts,
                            reasons: decReasons,
                            publicInterestAnalysis: decPublicInterest || undefined,
                            severabilityNote: decSeverability || undefined,
                          })
                        }
                        className="inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90"
                      >
                        <span className="material-symbols-outlined text-label-lg" aria-hidden="true">send</span>
                        <span>{t("approveIssue")}</span>
                      </button>
                    ) : active.status !== "closed" ? (
                      <button
                        type="button"
                        onClick={() => onAction(active._id, "patch", { status: "closed" })}
                        className="inline-flex items-center justify-center gap-1 min-h-[44px] px-gutter-md py-gutter-sm border-2 border-light-outline font-label text-label-lg rounded-sm"
                      >
                        <span className="material-symbols-outlined text-label-lg" aria-hidden="true">check_circle</span>
                        <span>{t("closeCase")}</span>
                      </button>
                    ) : (
                      <span className="font-label text-label-md text-on-acid-lime">{isHi ? "प्रकरण बंद" : "Case closed"}</span>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Collapsible Procedural Rail (SCR-005) */}
      {railOpen && active && (
        <aside
          aria-label="Procedural actions"
          className="w-full lg:w-[300px] shrink-0 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-sm">{isHi ? "प्रक्रिया पैनल" : "Procedural rail"}</h2>
            <button
              type="button"
              onClick={() => setRailOpen(false)}
              aria-label={isHi ? "प्रक्रिया पैनल बंद करें" : "Close procedural rail"}
              className="inline-flex items-center justify-center w-11 h-11 rounded-sm"
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {active.status === "assigned" && (
              <button
                type="button"
                onClick={() => onAction(active._id, "patch", { status: "under_review" })}
                className="min-h-[44px] px-gutter-sm bg-electric-cobalt text-on-electric-cobalt rounded-sm font-label text-label-md"
              >
                {isHi ? "समीक्षा शुरू करें" : "Start review"}
              </button>
            )}

            <button
              type="button"
              onClick={() => onAction(active._id, "patch", { apioReceived: !active.apioReceived })}
              className="min-h-[44px] px-gutter-sm border border-light-outline-variant rounded-sm font-label text-label-md text-left"
            >
              {active.apioReceived ? t("clearApio") : t("markApio")}
            </button>

            <label className="min-h-[44px] px-gutter-sm border border-light-outline-variant rounded-sm font-label text-label-md flex items-center gap-2 cursor-pointer">
              <span className="material-symbols-outlined text-label-md" aria-hidden="true">upload_file</span>
              <span>{t("uploadOfficerRecord")}</span>
              <input
                type="file"
                className="hidden"
                accept=".pdf,image/png,image/jpeg"
                onChange={(e) => onUpload(e, active._id)}
              />
            </label>

            {active.bpl?.claimed && !active.bpl?.verified && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onAction(active._id, "patch", { bplVerification: { verified: true } })}
                  className="flex-1 min-h-[44px] bg-acid-lime text-on-acid-lime rounded-sm font-label text-label-sm"
                >
                  {t("verifyBpl")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAction(active._id, "patch", { bplVerification: { verified: false, note: "Proof insufficient" } })
                  }
                  className="flex-1 min-h-[44px] bg-coral text-on-coral rounded-sm font-label text-label-sm"
                >
                  {t("rejectBpl")}
                </button>
              </div>
            )}

            {active.lifeOrLiberty?.requested && active.lifeOrLiberty.decision === "pending" && (
              <div className="p-gutter-sm border border-light-outline-variant rounded-sm flex flex-col gap-2">
                <p className="font-label text-label-sm">{isHi ? "जीवन या स्वतंत्रता (48 घंटे)" : "Life-or-Liberty (48h)"}</p>
                <input
                  type="text"
                  value={lolReason}
                  onChange={(e) => setLolReason(e.target.value)}
                  placeholder={isHi ? "निर्णय का कारण" : "Decision reason"}
                  className="min-h-[40px] px-2 border border-light-outline-variant rounded-sm text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAction(active._id, "patch", { lifeOrLibertyDecision: "approved", lifeOrLibertyReason: lolReason })
                    }
                    className="flex-1 min-h-[40px] bg-electric-cobalt text-on-electric-cobalt rounded-sm text-xs"
                  >
                    {isHi ? "48 घंटे स्वीकृत करें" : "Approve 48h"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAction(active._id, "patch", { lifeOrLibertyDecision: "rejected", lifeOrLibertyReason: lolReason })
                    }
                    className="flex-1 min-h-[40px] border border-light-outline-variant rounded-sm text-xs"
                  >
                    {isHi ? "अस्वीकार करें" : "Reject"}
                  </button>
                </div>
              </div>
            )}

            <div className="p-gutter-sm border border-light-outline-variant rounded-sm flex flex-col gap-2">
              <p className="font-label text-label-sm">{t("feeNoticeTitle")}</p>
              {!hasOpenPause ? (
                <>
                  <input
                    type="number"
                    min="1"
                    placeholder={isHi ? "₹ राशि" : "Rs."}
                    value={feeAmount}
                    onChange={(e) => setFeeAmount(e.target.value)}
                    className="min-h-[40px] px-2 border border-light-outline-variant rounded-sm text-xs"
                  />
                  <input
                    type="text"
                    placeholder={isHi ? "शुल्क नोटिस टिप्पणी" : "Fee notice note"}
                    value={feeNote}
                    onChange={(e) => setFeeNote(e.target.value)}
                    className="min-h-[40px] px-2 border border-light-outline-variant rounded-sm text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => onAction(active._id, "patch", { feeNotice: { amount: Number(feeAmount), note: feeNote } })}
                    className="min-h-[40px] border border-light-outline-variant rounded-sm text-xs font-label"
                  >
                    {t("issueFeeNotice")}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onAction(active._id, "patch", { feePayment: {} })}
                  className="min-h-[40px] bg-electric-cobalt text-on-electric-cobalt rounded-sm text-xs font-label"
                >
                  {t("recordFeePayment")}
                </button>
              )}
            </div>

            <div className="p-gutter-sm border border-light-outline-variant rounded-sm flex flex-col gap-2">
              <p className="font-label text-label-sm">{t("thirdPartyTitle")}</p>
              {!active.thirdParty?.notifiedAt ? (
                <>
                  <input
                    type="text"
                    value={tpName}
                    onChange={(e) => setTpName(e.target.value)}
                    placeholder={isHi ? "तृतीय-पक्ष का नाम" : "Third-party name"}
                    className="min-h-[40px] px-2 border border-light-outline-variant rounded-sm text-xs"
                  />
                  <input
                    type="text"
                    value={tpReason}
                    onChange={(e) => setTpReason(e.target.value)}
                    placeholder={isHi ? "धारा 11 नोटिस का कारण" : "Reason for Section 11 notice"}
                    className="min-h-[40px] px-2 border border-light-outline-variant rounded-sm text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onAction(active._id, "patch", { thirdPartyNotice: { partyName: tpName, reason: tpReason } })
                    }
                    className="min-h-[40px] border border-light-outline-variant rounded-sm text-xs font-label"
                  >
                    {t("send5DayNotice")}
                  </button>
                </>
              ) : !active.thirdParty?.respondedAt ? (
                <>
                  <input
                    type="text"
                    value={tpRep}
                    onChange={(e) => setTpRep(e.target.value)}
                    placeholder={isHi ? "प्रतिनिधित्व / उत्तर" : "Representation"}
                    className="min-h-[40px] px-2 border border-light-outline-variant rounded-sm text-xs"
                  />
                  <label className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={tpConsent} onChange={(e) => setTpConsent(e.target.checked)} />
                    {isHi ? "सहमति दी" : "Consented"}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onAction(active._id, "patch", {
                        thirdPartyResponse: { representation: tpRep, consentGiven: tpConsent },
                      })
                    }
                    className="min-h-[40px] border border-light-outline-variant rounded-sm text-xs font-label"
                  >
                    {t("recordTpResponse")}
                  </button>
                </>
              ) : (
                <p className="text-xs">
                  {active.thirdParty.consentGiven
                    ? isHi ? "सहमति दी" : "Consented"
                    : isHi ? "आपत्ति की" : "Objected"}
                </p>
              )}
            </div>

            <div className="p-gutter-sm border border-light-outline-variant rounded-sm flex flex-col gap-2">
              <p className="font-label text-label-sm">{t("transferTitle")}</p>
              <select
                value={transferAuthId}
                onChange={(e) => {
                  setTransferAuthId(e.target.value);
                  setTransferDeptId("");
                }}
                className="min-h-[40px] px-2 border border-light-outline-variant rounded-sm text-xs"
              >
                <option value="">{isHi ? "लक्षित प्राधिकरण" : "Target authority"}</option>
                {(authorities || []).map((a) => (
                  <option key={a._id} value={a._id}>{a.name}</option>
                ))}
              </select>
              <select
                value={transferDeptId}
                onChange={(e) => setTransferDeptId(e.target.value)}
                disabled={!transferAuthId}
                className="min-h-[40px] px-2 border border-light-outline-variant rounded-sm text-xs"
              >
                <option value="">{isHi ? "विभाग (वैकल्पिक)" : "Department (optional)"}</option>
                {filteredDepts.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder={isHi ? "स्थानांतरण का कारण" : "Transfer reason (min 5 chars)"}
                value={transferReason}
                onChange={(e) => {
                  setTransferReason(e.target.value);
                  if (transferFeedback) setTransferFeedback("");
                }}
                className="min-h-[40px] px-2 border border-light-outline-variant rounded-sm text-xs"
              />
              {transferFeedback && (
                <p role="status" className="text-xs font-label text-light-on-surface bg-light-surface-container px-2 py-1.5 rounded-sm border border-light-outline-variant">
                  {transferFeedback}
                </p>
              )}
              <button
                type="button"
                disabled={transferBusy}
                onClick={async () => {
                  if (!transferAuthId) {
                    setTransferFeedback(isHi ? "कृपया लक्षित प्राधिकरण चुनें।" : "Please select a target authority.");
                    return;
                  }
                  if (transferReason.trim().length < 5) {
                    setTransferFeedback(isHi ? "कृपया कम से कम 5 अक्षरों का कारण लिखें।" : "Please enter a transfer reason (at least 5 characters).");
                    return;
                  }
                  setTransferBusy(true);
                  setTransferFeedback("");
                  const res = await onAction(active._id, "patch", {
                    transfer: {
                      toAuthorityId: transferAuthId,
                      toDepartmentId: transferDeptId || undefined,
                      reason: transferReason.trim(),
                    },
                  });
                  setTransferBusy(false);
                  if (res?.ok) {
                    setTransferAuthId("");
                    setTransferDeptId("");
                    setTransferReason("");
                    setRailOpen(false);
                  } else if (res?.error) {
                    setTransferFeedback(res.error);
                  }
                }}
                className="min-h-[40px] border border-light-outline-variant rounded-sm text-xs font-label disabled:opacity-50"
              >
                {transferBusy ? (isHi ? "स्थानांतरण हो रहा है..." : "Transferring...") : t("transferBtn")}
              </button>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
