"use client";

import { m, useReducedMotion } from "motion/react";
import { statusLabel } from "@/lib/i18n";
import { motionTokens } from "@/lib/motion-tokens";

export function ApplicationStatusOverview({ applications, lang }) {
  const reduced = useReducedMotion();
  const counts = applications.reduce((result, application) => {
    result[application.status] = (result[application.status] || 0) + 1;
    return result;
  }, {});
  const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map(([, count]) => count));
  const title = lang === "hi" ? "स्थिति के अनुसार आवेदन" : "Applications by status";

  return <section className="card mb-6 p-5 sm:p-6" aria-label={title}>
    <h2 className="font-semibold text-foreground">{title}</h2>
    {rows.length ? <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{rows.map(([status, count]) => <li key={status}>
      <div className="mb-1 flex justify-between gap-2 text-sm"><span className="truncate text-muted-foreground">{statusLabel(status, lang)}</span><strong className="tabular-nums">{count}</strong></div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${statusLabel(status, lang)}: ${count}`}><m.div className="motion-progress-bar h-full origin-left rounded-full bg-primary" style={{ "--motion-progress": Math.max(0.04, count / max) }} initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: Math.max(0.04, count / max) }} transition={motionTokens.deliberate} /></div>
    </li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">{lang === "hi" ? "अभी कोई आवेदन नहीं" : "No applications yet"}</p>}
  </section>;
}
