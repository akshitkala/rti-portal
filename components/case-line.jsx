"use client";

import { m, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import { useLang } from "@/components/language-switcher";

export function computeCaseTiming(app) {
  const created = app?.createdAt ? new Date(app.createdAt) : new Date();
  const due = app?.deadline?.dueAt ? new Date(app.deadline.dueAt) : new Date(created.getTime() + 30 * 86400000);
  const totalDays = app?.deadline?.days || (app?.lifeOrLiberty?.decision === "approved" ? 2 : 30);
  const now = new Date();
  const elapsedDays = Math.max(0, Math.min(totalDays, Math.floor((now - created) / 86400000)));
  const remainingDays = app?.deadline?.completed
    ? 0
    : Math.max(0, Math.ceil((due - now) / 86400000));
  const overdueDays = !app?.deadline?.completed && now > due ? Math.max(1, Math.floor((now - due) / 86400000)) : 0;
  const pct = app?.deadline?.completed ? 100 : Math.min(100, Math.round((elapsedDays / Math.max(1, totalDays)) * 100));

  return { created, due, totalDays, elapsedDays, remainingDays, overdueDays, pct };
}

export function CaseLine({ app, compact = false }) {
  const { lang } = useLang();
  const isHi = lang === "hi";
  const reduced = useReducedMotion();
  const { totalDays, elapsedDays, pct } = computeCaseTiming(app);
  const isCompleted = Boolean(app?.deadline?.completed || app?.officialResponse?.body);
  const isOverdue = Boolean(app?.deadline?.deemedRefusal);
  const assignedPct = Math.min(100, (Math.min(5, totalDays) / Math.max(1, totalDays)) * 100);

  const dayWord = isHi ? "दिन" : "Day";
  const milestones = [
    { day: isHi ? "दिन 0" : "Day 0", label: isHi ? "दर्ज" : "Filed" },
    { day: `${dayWord} ${Math.min(5, totalDays)}`, label: isHi ? "आवंटित" : "Assigned" },
    { day: `${dayWord} ${elapsedDays}`, label: isCompleted ? (isHi ? "उत्तरित" : "Replied") : (isHi ? "आज" : "Today"), current: !isCompleted },
    { day: `${dayWord} ${totalDays}`, label: isOverdue ? (isHi ? "अवधि समाप्त" : "Overdue") : (isHi ? "अंतिम तिथि" : "Due"), done: isCompleted },
  ];

  return (
    <div className={compact ? "flex flex-col gap-gutter-xs" : "flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant"}>
      <div className="relative pt-gutter-xs pb-gutter-xs">
        <div className="relative h-5">
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-light-outline-variant dark:bg-dark-outline-variant" aria-hidden="true" />
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1" aria-hidden="true">
            <m.div
              className={`motion-progress-bar h-full origin-left ${isOverdue ? "bg-on-coral" : "bg-electric-cobalt"}`}
              style={{ "--motion-progress": pct / 100 }}
              initial={reduced ? false : { scaleX: 0 }}
              animate={{ scaleX: pct / 100 }}
              transition={motionTokens.deliberate}
              data-case-progress
            />
          </div>
          {[{ left: 0, active: true }, { left: assignedPct, active: elapsedDays >= Math.min(5, totalDays) || isCompleted }, { left: 100, active: isCompleted }].map((point, idx) => (
            <span
              key={idx}
              className={`absolute top-1/2 z-10 w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                point.active
                  ? "bg-electric-cobalt border-light-surface-container-low dark:border-dark-surface-container-low"
                  : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant"
              }`}
              style={{ left: `${point.left}%` }}
            />
          ))}
          {!isCompleted && (
            <m.span
              role="img"
              className="absolute top-1/2 z-20 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-light-surface-container-low bg-electric-cobalt dark:border-dark-surface-container-low"
              initial={reduced ? false : { left: "0%" }}
              animate={{ left: `${pct}%` }}
              transition={motionTokens.deliberate}
              aria-label={`${isHi ? "आज" : "Today"}: ${elapsedDays} ${isHi ? "दिन" : "days"}`}
            >
              <span className="h-2 w-2 rounded-full bg-on-electric-cobalt" />
            </m.span>
          )}
        </div>

        <div className="grid grid-cols-4 gap-gutter-xs mt-gutter-sm">
          {milestones.map((m, idx) => (
            <div
              key={m.label}
              className={idx === 0 ? "text-left" : idx === 3 ? "text-right" : "text-center"}
            >
              <p
                className={`font-mono text-label-sm tabular-nums ${
                  m.current
                    ? "text-electric-cobalt dark:text-dark-primary"
                    : "text-light-on-surface dark:text-dark-on-surface"
                }`}
              >
                {m.day}
              </p>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {m.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
