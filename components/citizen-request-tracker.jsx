"use client";

import { useState } from "react";
import { Clock3, Search } from "lucide-react";
import { useLang } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DEMO_CASE } from "@/lib/demo-case";
import { formatDateLocale, statusLabel } from "@/lib/i18n";

export function CitizenRequestTracker() {
  const { lang, t } = useLang();
  const [reference, setReference] = useState("");
  const [application, setApplication] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function track(event) {
    event.preventDefault();
    setLoading(true); setError(""); setApplication(null);
    try {
      const response = await fetch(`/api/applications/track/${encodeURIComponent(reference.trim())}`, { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) { setError(t("trackerNotFound")); return; }
      setApplication(data.application);
    } catch { setError(t("trackerNotFound")); }
    finally { setLoading(false); }
  }

  return <Card interactive className="mb-7 rounded-[24px] shadow-sm" id="track-request"><CardContent className="p-5 sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-primary">{t("trackerTitle")}</p><p className="mt-1 text-sm text-muted-foreground">{t("trackerSub")}</p></div><Badge variant="secondary">{t("trackerReferenceHint")}</Badge></div>
    <form onSubmit={track} className="mt-5 flex flex-col gap-3 sm:flex-row"><div className="flex-1"><label htmlFor="request-reference" className="sr-only">{t("trackerReferenceLabel")}</label><Input id="request-reference" name="reference" autoComplete="off" placeholder="RTI-YYYY-123456" value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} required aria-describedby="tracker-help" /></div><Button type="submit" disabled={loading}><Search size={16} />{loading ? t("trackerLoading") : t("trackerSubmit")}</Button><Button type="button" variant="outline" onClick={() => { setReference(DEMO_CASE.reference); setApplication({ ...DEMO_CASE, __demo: true }); setError(""); }}>{t("trackerTrySample")}</Button></form>
    <p id="tracker-help" className="mt-2 text-xs text-muted-foreground">{t("trackerLostReference")}</p>
    {error && <p role="alert" className="motion-shake mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
    {application && <div className="motion-banner mt-5 rounded-2xl border border-border bg-muted/40 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono text-xs text-muted-foreground">{application.referenceNumber || application.reference}</p><h3 className="mt-1 font-semibold">{application.subject}</h3></div><Badge variant="outline">{application.__demo ? t("trackerSampleBadge") : statusLabel(application.status, lang)}</Badge></div><div className="mt-4 grid gap-3 text-sm sm:grid-cols-3"><Info label={t("trackerResultStatus")} value={application.__demo ? t("trackerUnderReview") : statusLabel(application.status, lang)} /><Info label={t("trackerSubmittedAt")} value={formatDateLocale(application.submittedAt, lang, true)} /><Info label={t("trackerUpdatedAt")} value={formatDateLocale(application.updatedAt, lang, true)} /></div><div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Clock3 size={15} />{application.__demo ? t("trackerNoResponse") : application.officialResponse?.body || t("trackerNoResponse")}</div></div>}
  </CardContent></Card>;
}
function Info({ label, value }) { return <div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-medium">{value || "—"}</p></div>; }
