"use client";
import { useEffect, useState } from "react";
import { LogOut, Scale, ShieldCheck } from "lucide-react";
import { useLang } from "@/components/language-switcher";
import { formatDateLocale, outcomeLabel, statusLabel, translateApiMessage, translateTimelineMessage } from "@/lib/i18n";

export default function FaaPortal({ user, authorityName, authorityAddress }) {
  const { lang, t } = useLang();
  const [appeals, setAppeals] = useState([]);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const [lateReason, setLateReason] = useState("");
  const [extendReason, setExtendReason] = useState("");
  const [outcome, setOutcome] = useState("upheld");
  const [orderText, setOrderText] = useState("");

  const load = async () => {
    try {
      const r = await fetch("/api/appeals", { cache: "no-store" });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        setNotice(translateApiMessage(d.error || "Action failed", lang));
        return;
      }
      const d = await r.json();
      setAppeals(d.appeals || []);
    } catch {
      setNotice(translateApiMessage("Action failed", lang));
    }
  };

  useEffect(() => {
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
      load();
    } catch {
      setNotice(translateApiMessage("Action failed", lang));
    }
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.dispatchEvent(new Event("rti-auth-changed"));
      location.href = "/";
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
            <ShieldCheck size={22} />
          </span>
          <div>
            <p className="text-xs font-bold tracking-widest text-teal">{t("faaTitle")}</p>
            <h1 className="text-2xl font-bold text-navy">{t("hello")}, {user.name}</h1>
            <p className="text-xs text-slate-600">
              {authorityName || t("noAuthorityAssigned")}
              {authorityAddress ? ` — ${authorityAddress}` : ""}
            </p>
          </div>
        </div>
        <button className="btn-secondary" onClick={logout}>
          <LogOut size={16} />
          {t("signOut")}
        </button>
      </div>

      {notice && (
        <div role="status" className="mb-5 rounded-lg border border-teal/20 bg-teal/10 px-4 py-3 text-sm text-navy">
          {notice}
        </div>
      )}

      <section className="card mb-6 p-5 sm:p-6" aria-label={lang === "hi" ? "अपील की स्थिति" : "Appeal status overview"}>
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-primary">{lang === "hi" ? "कार्यभार" : "WORKLOAD"}</p><h2 className="mt-1 text-lg font-semibold">{t("appealsQueue")}</h2></div><p className="text-sm text-muted-foreground">{appeals.length} {lang === "hi" ? "कुल अपीलें" : "total appeals"}</p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3"><AppealMetric label={lang === "hi" ? "निर्णय लंबित" : "Awaiting decision"} value={appeals.filter((a) => !["decided", "rejected_late"].includes(a.status)).length} /><AppealMetric label={lang === "hi" ? "विलंबित" : "Overdue"} value={appeals.filter((a) => a.deadline?.isOverdue).length} /><AppealMetric label={lang === "hi" ? "निर्णीत" : "Decided"} value={appeals.filter((a) => a.status === "decided").length} /></div>
      </section>

      {!selected ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-navy">{t("appealsQueue")}</h2>
            <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-slate-500 shadow-sm">
              {appeals.length}
            </span>
          </div>

          {appeals.map((a) => (
            <button
              key={a._id}
              onClick={() => setSelected(a)}
              className="card w-full p-5 text-left transition hover:border-teal/40 hover:shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-teal">{a.reference}</span>
                <div className="flex flex-wrap gap-2">
                  {a.deadline?.isOverdue && (
                    <span className="status bg-rose-100 text-rose-700">{t("overdue")}</span>
                  )}
                  <span className="status bg-slate-100 text-slate-700">
                    {statusLabel(a.status, lang)}
                  </span>
                </div>
              </div>
              <h3 className="mt-2 font-bold text-navy">
                {a.application?.reference} — {a.application?.subject}
              </h3>
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{a.grounds}</p>
              <p className="mt-3 text-xs text-slate-500">
                {a.deadline?.completed
                  ? t("completed")
                  : a.deadline?.dueAt
                    ? `${t("duePrefix")} ${formatDateLocale(a.deadline.dueAt, lang)} (${a.deadline.days} ${t("daysShort")})`
                    : ""}
              </p>
            </button>
          ))}

          {!appeals.length && (
            <div className="card p-10 text-center text-slate-500">
              {t("noAppealsYet")}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-5">
          <button className="text-sm font-medium text-teal" onClick={() => setSelected(null)}>
            {t("backToAppeals")}
          </button>

          <article className="card space-y-4 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-teal">{selected.reference}</p>
                <h2 className="mt-1 text-xl font-bold text-navy">
                  {selected.application?.reference}: {selected.application?.subject}
                </h2>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs">
                {statusLabel(selected.status, lang)}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
              <p className="font-semibold text-navy">
                {t("appealWindow")}: {selected.deadline?.days || 30} {t("appealDays")}
                {selected.extendedTo45Days ? ` ${t("extendedWithReasons")}` : ""}
              </p>
              {selected.deadline?.dueAt && !selected.deadline?.completed && (
                <p className="mt-1">
                  {t("duePrefix")} {formatDateLocale(selected.deadline.dueAt, lang, true)}
                  {selected.deadline.isOverdue ? ` ${t("overdueSuffix")}` : ""}
                </p>
              )}
              {selected.extensionReason && (
                <p className="mt-1">{selected.extensionReason}</p>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-navy">{t("appellantGrounds")}</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{selected.grounds}</p>
              {selected.lateFiling?.isLate && (
                <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>{t("lateFilingCause")}</strong> {selected.lateFiling.citizenCause}
                  {selected.lateFiling.admissionReason
                    ? ` | ${selected.lateFiling.admitted ? t("admitted") : t("rejected")} (${selected.lateFiling.admissionReason})`
                    : ""}
                </p>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-sm font-semibold text-navy">{t("originalRequest")}</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                {selected.application?.body}
              </p>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-sm font-semibold text-navy">{t("pioResponseLabel")}</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                {selected.application?.officialResponse?.body || t("noPioResponse")}
              </p>
            </div>

            {(selected.application?.documents || []).length > 0 && (
              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-sm font-semibold text-navy">{t("relevantFiles")}</h3>
                <ul className="mt-2 space-y-2">
                  {selected.application.documents.map((doc, idx) => {
                    const docId = doc._id || doc.gridfsId;
                    return (
                      <li
                        key={docId || idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                      >
                        <span>
                          {doc.originalName}{" "}
                          <span className="text-xs text-slate-500">
                            ({doc.source === "officer" ? t("includedInReply") : t("citizenFile")})
                          </span>
                        </span>
                        {docId ? (
                          <a
                            className="text-xs font-semibold text-teal underline"
                            href={`/api/appeals/${selected._id}/documents/${docId}`}
                          >
                            {t("download")}
                          </a>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </article>

          {selected.status !== "decided" && selected.status !== "rejected_late" && (
            <article className="card space-y-4 p-6">
              <div className="flex items-center gap-2">
                <Scale size={18} className="text-teal" />
                <h3 className="font-bold text-navy">{t("faaControls")}</h3>
              </div>

              {selected.status === "filed" && (
                <button
                  type="button"
                  onClick={() => act(selected._id, { action: "assign" })}
                  className="btn-secondary text-xs"
                >
                  {t("assignToMe")}
                </button>
              )}

              {selected.status === "late_pending_admission" && (
                <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs font-semibold text-amber-900">
                    {t("lateAdmissionTitle")}
                  </p>
                  <input
                    className="field text-xs"
                    value={lateReason}
                    onChange={(e) => setLateReason(e.target.value)}
                    placeholder={t("lateAdmissionReasonPlaceholder")}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        act(selected._id, { action: "admit_late", admitted: true, reason: lateReason })
                      }
                      className="btn-primary text-xs"
                    >
                      {t("admitLate")}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        act(selected._id, { action: "admit_late", admitted: false, reason: lateReason })
                      }
                      className="btn-secondary text-xs"
                    >
                      {t("rejectLate")}
                    </button>
                  </div>
                </div>
              )}

              {!selected.extendedTo45Days && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-navy">
                    {t("extendTitle")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      className="field flex-1 text-xs"
                      value={extendReason}
                      onChange={(e) => setExtendReason(e.target.value)}
                      placeholder={t("extensionReasonPlaceholder")}
                    />
                    <button
                      type="button"
                      onClick={() => act(selected._id, { action: "extend", reason: extendReason })}
                      className="btn-secondary text-xs"
                    >
                      {t("extendBtn")}
                    </button>
                  </div>
                </div>
              )}

              {selected.status !== "late_pending_admission" && (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-navy">{t("issueOrderTitle")}</p>
                  <select
                    className="field text-sm"
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                  >
                    <option value="upheld">{outcomeLabel("upheld", lang)}</option>
                    <option value="modified">{outcomeLabel("modified", lang)}</option>
                    <option value="remanded">{outcomeLabel("remanded", lang)}</option>
                    <option value="dismissed">{outcomeLabel("dismissed", lang)}</option>
                  </select>
                  <textarea
                    className="field min-h-36 text-sm"
                    value={orderText}
                    onChange={(e) => setOrderText(e.target.value)}
                    placeholder={t("faaOrderPlaceholder")}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      act(selected._id, { action: "decide", outcome, orderText })
                    }
                    className="btn-primary text-sm"
                  >
                    {t("issueOrderBtn")}
                  </button>
                </div>
              )}
            </article>
          )}

          {selected.decision?.orderText && (
            <article className="card border-emerald-200 bg-emerald-50/40 p-6">
              <h3 className="font-bold text-navy">
                {t("issuedOrderTitle")} ({outcomeLabel(selected.decision.outcome, lang)})
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                {selected.decision.orderText}
              </p>
              {selected.decision.decidedAt && (
                <p className="mt-3 text-xs text-slate-500">
                  {formatDateLocale(selected.decision.decidedAt, lang, true)}
                </p>
              )}
            </article>
          )}

          <article className="card p-6">
            <h3 className="font-bold text-navy">{t("appealTimeline")}</h3>
            <ol className="mt-4 space-y-3 border-l border-slate-200 pl-4">
              {selected.timeline?.map((tItem, i) => (
                <li key={i}>
                  <p className="text-sm font-medium">{translateTimelineMessage(tItem.message, lang)}</p>
                  <p className="text-xs text-slate-500">{formatDateLocale(tItem.at, lang, true)}</p>
                </li>
              ))}
            </ol>
          </article>
        </section>
      )}
    </main>
  );
}

function AppealMetric({ label, value }) {
  return <div className="rounded-xl border border-border bg-muted/40 p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p></div>;
}
