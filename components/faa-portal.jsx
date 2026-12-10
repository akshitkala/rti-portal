"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "@/components/language-switcher";
import { WorkspaceShell } from "@/components/workspace-shell";
import { CaseLine } from "@/components/case-line";
import {
  formatDateLocale,
  outcomeLabel,
  statusLabel,
  translateApiMessage,
  translateTimelineMessage,
} from "@/lib/i18n";

export default function FaaPortal({ user, authorityName, authorityAddress, initialAppeals }) {
  const { lang, t } = useLang();
  const isHi = lang === "hi";
  const searchParams = useSearchParams();
  const view = searchParams?.get("view") || "docket";

  const [appeals, setAppeals] = useState(initialAppeals || []);
  const [selected, setSelected] = useState(initialAppeals?.[0] || null);
  const [notice, setNotice] = useState("");
  const [lateReason, setLateReason] = useState("");
  const [extendReason, setExtendReason] = useState("");
  const [outcome, setOutcome] = useState("upheld");
  const [orderText, setOrderText] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [inspectOrder, setInspectOrder] = useState(null);

  const load = async () => {
    try {
      const r = await fetch("/api/appeals", { cache: "no-store" });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        setNotice(translateApiMessage(d.error || "Action failed", lang));
        return;
      }
      const d = await r.json();
      const list = d.appeals || [];
      setAppeals(list);
      if (list.length && !selected) {
        setSelected(list[0]);
      }
    } catch {
      setNotice(translateApiMessage("Action failed", lang));
    }
  };

  useEffect(() => {
    setInspectOrder(null);
  }, [view]);

  useEffect(() => {
    if (initialAppeals) return;
    void load();
  }, []);

  async function act(id, payload) {
    setNotice("");
    try {
      const r = await fetch(`/api/appeals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setNotice(translateApiMessage(d.error || "Action failed", lang));
      setSelected(d.appeal);
      setLateReason("");
      setExtendReason("");
      setOrderText("");
      setNotice(t("firstAppealUpdated"));
      void load();
    } catch {
      setNotice(translateApiMessage("Action failed", lang));
    }
  }

  const filteredAppeals = useMemo(() => {
    if (view === "orders") return appeals.filter((a) => a.status === "decided" || a.status === "rejected_late");
    if (view === "hearings") return appeals.filter((a) => a.status === "under_review" || a.status === "assigned");
    return appeals;
  }, [appeals, view]);

  const active =
    (selected && filteredAppeals.some((a) => a._id === selected._id) ? selected : null) ||
    filteredAppeals[0] ||
    null;
  const openCount = appeals.filter((a) => !["decided", "rejected_late"].includes(a.status)).length;
  const remainingDays = active?.deadline?.dueAt
    ? Math.max(0, Math.ceil((new Date(active.deadline.dueAt) - new Date()) / 86400000))
    : active?.deadline?.days || 30;

  return (
    <WorkspaceShell user={user}>
      <div key={`faa-${view}`} className="motion-view-enter flex flex-col gap-section max-w-6xl">
        {/* Page Header */}
        {view === "hearings" ? (
          <header className="flex flex-wrap items-end justify-between gap-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isHi ? "सुनवाई कैलेंडर" : "Hearing calendar"} · {filteredAppeals.length} {isHi ? "सत्र" : filteredAppeals.length === 1 ? "session" : "sessions"}
              </span>
              <h1 className="font-display text-display-md-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                {lang === "hi" ? "अपीलीय सुनवाई" : "Appellate hearings"}
              </h1>
            </div>
          </header>
        ) : view === "orders" ? (
          <header className="flex flex-wrap items-end justify-between gap-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {lang === "hi" ? "धारा 19(6) आदेश रजिस्टर" : "Section 19(6) speaking orders register"}
              </span>
              <h1 className="font-display text-display-md-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                {lang === "hi" ? "जारी आदेश" : "Issued orders"}
              </h1>
            </div>
            <div className="relative flex items-center w-full sm:w-80">
              <span className="material-symbols-outlined absolute left-3 text-light-on-surface-variant pointer-events-none" aria-hidden="true">search</span>
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder={isHi ? "आदेश संख्या या विषय खोजें..." : "Search order ID or subject..."}
                aria-label={isHi ? "जारी आदेश खोजें" : "Search issued orders"}
                className="min-h-[44px] w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
              />
            </div>
          </header>
        ) : (
          <header className="flex flex-wrap items-end justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isHi ? "प्रथम अपीलीय पीठ · धारा 19(1)" : "First Appellate Bench · Section 19(1)"} {authorityName ? `· ${authorityName}` : ""}
              </span>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                {isHi
                  ? `${openCount} ${openCount === 1 ? "अपील" : "अपीलें"} आदेश की प्रतीक्षा में`
                  : `${openCount} ${openCount === 1 ? "appeal" : "appeals"} awaiting order`}
              </h1>
              {authorityAddress && (
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {authorityAddress}
                </p>
              )}
            </div>

            <div className="flex items-center gap-gutter-md">
              <div className="px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm">
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isHi ? "वैधानिक अवधि" : "Statutory window"}
                </p>
                <p className="font-mono text-mono-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "30–45 दिन" : "30–45 days"}
                </p>
              </div>
            </div>
          </header>
        )}

        {notice && (
          <div role="status" className="px-gutter-md py-gutter-sm bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm font-label text-label-md">
            {notice}
          </div>
        )}

        {view === "orders" && !inspectOrder ? (() => {
          const q = orderSearch.trim().toLowerCase();
          const rows = q
            ? filteredAppeals.filter((a) =>
                `${a.reference || ""} ${a.application?.subject || ""} ${a.decision?.outcome || ""}`.toLowerCase().includes(q)
              )
            : filteredAppeals;
          return (
            <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm overflow-x-auto">
              {rows.length === 0 ? (
                <p className="p-gutter-xl font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isHi ? "अभी कोई आदेश जारी नहीं किया गया है।" : "No issued orders yet."}
                </p>
              ) : (
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b-2 border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container">
                      <th className="py-gutter-md px-gutter-lg font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">{isHi ? "आदेश व अपील" : "Order & Appeal"}</th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">{isHi ? "निर्णय" : "Outcome"}</th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">{isHi ? "जारी तिथि" : "Issue Date"}</th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">{isHi ? "कार्रवाई" : "Actions"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {rows.map((a) => (
                      <tr key={a._id} className="hover:bg-light-surface dark:hover:bg-dark-surface">
                        <td className="py-gutter-lg px-gutter-lg">
                          <p className="font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-dark-primary">{a.reference}</p>
                          <p className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">{a.application?.subject || "First Appeal"}</p>
                        </td>
                        <td className="py-gutter-lg px-gutter-lg">
                          <span className="inline-flex items-center gap-1 px-gutter-sm py-1 bg-acid-lime text-on-acid-lime font-label text-label-sm rounded-sm">
                            {outcomeLabel(a.decision?.outcome || a.status, lang)}
                          </span>
                        </td>
                        <td className="py-gutter-lg px-gutter-lg font-mono text-label-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                          {formatDateLocale(a.decision?.decidedAt || a.updatedAt || a.createdAt, lang)}
                        </td>
                        <td className="py-gutter-lg px-gutter-lg text-right">
                          <button
                            type="button"
                            onClick={() => { setSelected(a); setInspectOrder(a._id); }}
                            className="min-h-[44px] px-gutter-md border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md hover:border-light-outline"
                          >
                            {isHi ? "खोलें" : "Open"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          );
        })() : !active ? (
          <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-xl">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi ? "इस सूची में अभी कोई अपील नहीं है।" : "No appeals in this docket yet."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Left 8 Cols: Active Appeal Case + Remaining Docket */}
            <section className="lg:col-span-8 flex flex-col gap-gutter-lg" aria-labelledby="focal-appeal-title">
              <article className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-xl flex flex-col gap-gutter-lg">
                <div className="flex flex-wrap items-start justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      {active.deadline?.isOverdue ? (
                        <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-coral text-on-coral font-label text-label-sm rounded-sm">
                          <span className="material-symbols-outlined shrink-0 text-label-md" aria-hidden="true">warning</span>
                          <span>{isHi ? "अवधि समाप्त" : "Overdue"}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-cobalt-tint text-on-cobalt-tint font-label text-label-sm rounded-sm">
                          <span>{statusLabel(active.status, lang)}</span>
                        </span>
                      )}
                      <span className="font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-dark-primary">
                        {active.reference}
                      </span>
                      {active.application?.reference && (
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isHi ? "मूल:" : "Orig:"} {active.application.reference}
                        </span>
                      )}
                    </div>
                    <h2
                      id="focal-appeal-title"
                      className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance"
                    >
                      {active.application?.subject || (isHi ? "प्रथम अपील" : "First Appeal")}
                    </h2>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-display text-display-md-mobile md:text-display-md tabular-nums text-on-coral leading-none">
                      {remainingDays}
                    </span>
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isHi ? "आदेश हेतु शेष दिन" : "days to order"}
                    </p>
                  </div>
                </div>

                {active.application && <CaseLine app={active.application} />}

                {/* Appellant vs PIO Record Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-start border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-lg">
                  <div className="p-gutter-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex flex-col gap-gutter-xs">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {t("appellantGrounds")}
                    </p>
                    <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty whitespace-pre-wrap">
                      {active.grounds}
                    </p>
                  </div>
                  <div className="p-gutter-md bg-coral border border-light-outline-variant rounded-sm flex flex-col gap-gutter-xs">
                    <p className="font-label text-label-sm text-on-coral">
                      {t("pioResponseLabel")}
                    </p>
                    <details className="group">
                      <summary className="list-none cursor-pointer">
                        <p className="font-body text-body-md text-on-coral text-pretty whitespace-pre-wrap line-clamp-6 group-open:line-clamp-none">
                          {active.application?.officialResponse?.body || t("noPioResponse")}
                        </p>
                        {active.application?.officialResponse?.body && (
                          <span className="mt-2 inline-flex font-label text-label-sm text-on-coral underline underline-offset-2">
                            <span className="group-open:hidden">{isHi ? "पूरा उत्तर दिखाएं" : "Show full response"}</span>
                            <span className="hidden group-open:inline">{isHi ? "कम दिखाएं" : "Show less"}</span>
                          </span>
                        )}
                      </summary>
                    </details>
                  </div>
                </div>

                {(active.application?.documents || []).length > 0 && (
                  <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md">
                    <p className="font-label text-label-sm text-light-on-surface-variant mb-2">
                      {t("relevantFiles")}
                    </p>
                    <div className="flex flex-wrap gap-gutter-sm">
                      {active.application.documents.map((doc, idx) => {
                        const docId = doc._id || doc.gridfsId;
                        return docId ? (
                          <a
                            key={docId}
                            href={`/api/appeals/${active._id}/documents/${docId}`}
                            className="inline-flex items-center gap-1 px-gutter-sm py-1 bg-light-surface dark:bg-dark-surface border border-light-outline-variant rounded-sm font-label text-label-sm hover:border-light-outline"
                          >
                            <span className="material-symbols-outlined text-label-md" aria-hidden="true">description</span>
                            <span>{doc.originalName}</span>
                          </a>
                        ) : (
                          <span key={idx} className="font-label text-label-sm text-light-on-surface-variant">
                            {doc.originalName}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {active.decision?.orderText && (
                  <div className="p-gutter-md bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm">
                    <p className="font-label text-label-sm uppercase">
                      {t("issuedOrderTitle")} ({outcomeLabel(active.decision.outcome, lang)})
                    </p>
                    <p className="font-body text-body-md mt-1 whitespace-pre-wrap">{active.decision.orderText}</p>
                  </div>
                )}

                {(active.timeline || []).length > 0 && (
                  <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md">
                    <p className="font-label text-label-sm text-light-on-surface-variant mb-2">
                      {t("timeline")}
                    </p>
                    <ul className="space-y-1">
                      {active.timeline.map((item, i) => (
                        <li key={i} className="flex justify-between gap-2 font-label text-label-sm">
                          <span>{translateTimelineMessage(item.message, lang)}</span>
                          <span className="font-mono text-light-on-surface-variant shrink-0">
                            {formatDateLocale(item.at, lang, true)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>

              {/* Next in Docket */}
              <section className="flex flex-col gap-gutter-md" aria-labelledby="docket-heading">
                <h2 id="docket-heading" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "सूची" : "Docket"} ({filteredAppeals.length})
                </h2>
                <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {filteredAppeals.map((a) => (
                    <button
                      key={a._id}
                      type="button"
                      onClick={() => setSelected(a)}
                      className={`w-full text-left p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md hover:bg-light-surface dark:hover:bg-dark-surface transition-colors ${
                        a._id === active._id ? "bg-cobalt-tint dark:bg-dark-surface-container-high border-l-4 border-electric-cobalt" : ""
                      }`}
                    >
                      <div className="flex flex-col gap-gutter-xs">
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-mono text-mono-md tabular-nums text-electric-cobalt dark:text-dark-primary">
                            {a.reference}
                          </span>
                          <span className="px-gutter-sm py-0.5 bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm rounded-sm">
                            {statusLabel(a.status, lang)}
                          </span>
                        </div>
                        <p className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                          {a.application?.subject || a.grounds}
                        </p>
                      </div>
                      <span className="font-mono text-label-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {a.deadline?.days || 30}{isHi ? " दिन की अवधि" : "d window"}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </section>

            {/* Right 4 Cols: Order Decision Composer */}
            <aside className="lg:col-span-4 flex flex-col gap-gutter-lg" aria-label="Draft appellate order">
              {active.status !== "decided" && active.status !== "rejected_late" ? (
                <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
                  <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                    {isHi ? "अपीलीय आदेश जारी करें" : "Issue appellate order"}
                  </h2>

                  {active.status === "filed" && (
                    <button
                      type="button"
                      onClick={() => act(active._id, { action: "assign" })}
                      className="min-h-[44px] w-full px-gutter-md border-2 border-light-outline rounded-sm font-label text-label-md hover:bg-light-surface-container"
                    >
                      {t("assignToMe")}
                    </button>
                  )}

                  {active.status === "late_pending_admission" && (
                    <div className="p-gutter-sm bg-coral border border-light-outline-variant rounded-sm flex flex-col gap-2">
                      <p className="font-label text-label-sm text-on-coral">{t("lateAdmissionTitle")}</p>
                      <input
                        type="text"
                        value={lateReason}
                        onChange={(e) => setLateReason(e.target.value)}
                        placeholder={t("lateAdmissionReasonPlaceholder")}
                        className="min-h-[40px] px-2 bg-light-surface-container-low border border-light-outline-variant rounded-sm text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => act(active._id, { action: "admit_late", admitted: true, reason: lateReason })}
                          className="flex-1 min-h-[40px] bg-electric-cobalt text-on-electric-cobalt rounded-sm text-xs font-label"
                        >
                          {t("admitLate")}
                        </button>
                        <button
                          type="button"
                          onClick={() => act(active._id, { action: "admit_late", admitted: false, reason: lateReason })}
                          className="flex-1 min-h-[40px] bg-light-surface-container-low border border-light-outline-variant rounded-sm text-xs font-label"
                        >
                          {t("rejectLate")}
                        </button>
                      </div>
                    </div>
                  )}

                  {!active.extendedTo45Days && (
                    <div className="p-gutter-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant rounded-sm flex flex-col gap-2">
                      <p className="font-label text-label-sm">{t("extendTitle")}</p>
                      <input
                        type="text"
                        value={extendReason}
                        onChange={(e) => setExtendReason(e.target.value)}
                        placeholder={t("extensionReasonPlaceholder")}
                        className="min-h-[40px] px-2 bg-light-surface-container-low border border-light-outline-variant rounded-sm text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => act(active._id, { action: "extend", reason: extendReason })}
                        className="min-h-[40px] border border-light-outline-variant rounded-sm text-xs font-label hover:border-light-outline"
                      >
                        {t("extendBtn")}
                      </button>
                    </div>
                  )}

                  {active.status !== "late_pending_admission" && (
                    <>
                      <fieldset className="flex flex-col gap-gutter-xs">
                        <legend className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-gutter-xs">
                          {isHi ? "निर्णय" : "Decision"}
                        </legend>
                        {["upheld", "modified", "remanded", "dismissed"].map((val) => (
                          <label
                            key={val}
                            className={`flex items-center gap-gutter-sm p-gutter-sm border rounded-sm cursor-pointer hover:border-light-outline ${
                              outcome === val ? "border-2 border-electric-cobalt bg-cobalt-tint dark:bg-dark-surface-container-high" : "border-light-outline-variant"
                            }`}
                          >
                            <input
                              type="radio"
                              name="order_decision"
                              value={val}
                              checked={outcome === val}
                              onChange={() => setOutcome(val)}
                              className="text-electric-cobalt focus:ring-electric-cobalt"
                            />
                            <span className="font-body text-body-md">{outcomeLabel(val, lang)}</span>
                          </label>
                        ))}
                      </fieldset>

                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md">{t("issueOrderTitle")}</span>
                        <textarea
                          rows={5}
                          value={orderText}
                          onChange={(e) => setOrderText(e.target.value)}
                          placeholder={isHi ? "धारा 19(1) के अंतर्गत सकारण आदेश..." : "Reasoned order under Section 19(1)..."}
                          className="w-full p-gutter-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant rounded-sm font-body text-body-md"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => act(active._id, { action: "decide", outcome, orderText })}
                        className="inline-flex items-center justify-center gap-1 min-h-[44px] w-full px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90"
                      >
                        <span className="material-symbols-outlined text-label-lg" aria-hidden="true">gavel</span>
                        <span>{isHi ? "आदेश जारी करें" : "Issue order"}</span>
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm p-gutter-lg">
                  <p className="font-headline text-headline-sm">{isHi ? "आदेश जारी किया गया" : "Order issued"}</p>
                  <p className="font-body text-body-md mt-1">
                    {isHi
                      ? `यह प्रथम अपील इस स्थिति के साथ निस्तारित की गई है: ${statusLabel(active.status, lang)}।`
                      : `This First Appeal has been disposed with status: ${statusLabel(active.status, lang)}.`}
                  </p>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
