"use client";

import { statusLabel } from "@/lib/i18n";
import { AnimatedCounter, ProgressBar } from "@/components/motion/primitives";

export function ApplicationStatusOverview({ applications, lang }) {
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
      <div className="mb-1 flex justify-between gap-2 text-sm"><span className="truncate text-muted-foreground">{statusLabel(status, lang)}</span><strong className="tabular-nums"><AnimatedCounter value={count} /></strong></div>
      <ProgressBar value={Math.max(0.04, count / max)} max={1} className="h-2 rounded-full bg-muted" barClassName="rounded-full bg-primary" ariaLabel={`${statusLabel(status, lang)}: ${count}`} />
    </li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">{lang === "hi" ? "अभी कोई आवेदन नहीं" : "No applications yet"}</p>}
  </section>;
}
