"use client";
import { useEffect, useState } from "react";
import { BarChart3, Building2, LogOut, Shield, UserPlus, Users } from "lucide-react";
import { useLang } from "@/components/language-switcher";
import { AdminDashboardSkeleton } from "@/components/loading-states";
import { InlineErrorBanner } from "@/components/error-states";
import { statusLabel, translateApiMessage } from "@/lib/i18n";
import { m, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";

export default function Admin() {
  const reduced = useReducedMotion();
  const { lang, t } = useLang();
  const isHi = lang === "hi";
  const [users, setUsers] = useState([]);
  const [authorities, setAuthorities] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState(null);
  const [apps, setApps] = useState([]);
  const [appeals, setAppeals] = useState([]);
  const [caseScope, setCaseScope] = useState("review");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [u, a, p, au, dp, ap] = await Promise.all([
        fetch("/api/admin/users", { cache: "no-store" }),
        fetch("/api/admin/analytics", { cache: "no-store" }),
        fetch("/api/applications", { cache: "no-store" }),
        fetch("/api/admin/authorities", { cache: "no-store" }),
        fetch("/api/admin/departments", { cache: "no-store" }),
        fetch("/api/appeals", { cache: "no-store" }),
      ]);
      if (!u.ok || !a.ok) {
        const isAuth = u.status === 401 || u.status === 403 || a.status === 401 || a.status === 403;
        return setError(
          isAuth
            ? translateApiMessage("Administrator access is required.", lang)
            : isHi
            ? "प्रशासन डेटा लोड नहीं हो सका। कृपया पुनः प्रयास करें।"
            : "Could not load administration data. Please try again."
        );
      }
      setUsers((await u.json()).users);
      setStats(await a.json());
      if (p.ok) setApps((await p.json()).applications || []);
      if (au.ok) setAuthorities((await au.json()).authorities || []);
      if (dp.ok) setDepartments((await dp.json()).departments || []);
      if (ap.ok) setAppeals((await ap.json()).appeals || []);
    } catch {
      setError(
        isHi
          ? "प्रशासन डेटा लोड नहीं हो सका। कृपया रीफ़्रेश करके पुनः प्रयास करें।"
          : "Could not load administration data. Please refresh and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  async function update(user, role, authority, departmentId) {
    setError("");
    setNotice("");
    try {
      const r = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: user._id,
          role,
          authority: authority || null,
          departmentId: departmentId || null,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setError(d.error ? translateApiMessage(d.error, lang) : (isHi ? "उपयोगकर्ता अपडेट नहीं हो सका।" : "Could not update the user."));
      setNotice(isHi ? `${user.name} की पहुंच अपडेट हो गई है।` : `${user.name}'s access has been updated.`);
      void load();
    } catch {
      setError(isHi ? "उपयोगकर्ता अपडेट नहीं हो सका। कृपया पुनः प्रयास करें।" : "Could not update the user. Please try again.");
    }
  }

  async function createStaff(form) {
    setError("");
    setNotice("");
    let r;
    try {
      r = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } catch {
      throw new Error(isHi ? "खाता नहीं बन सका। कृपया पुनः प्रयास करें।" : "Could not create account. Please try again.");
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error ? translateApiMessage(d.error, lang) : (isHi ? "खाता नहीं बन सका।" : "Could not create account."));
    setNotice(
      isHi
        ? `${d.user.name} को जोड़ा गया (${d.user.role === "faa" ? "FAA" : "PIO"})।`
        : `${d.user.name} has been added (${d.user.role === "faa" ? "FAA" : "PIO"}).`
    );
    void load();
  }

  async function assignApplication(app, departmentId, assignedOfficer) {
    setError("");
    setNotice("");
    const payload = { departmentId, assignedOfficer: assignedOfficer || null };
    if (app.status === "submitted" && departmentId) payload.status = "assigned";
    try {
      const r = await fetch(`/api/applications/${app._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setError(d.error ? translateApiMessage(d.error, lang) : (isHi ? "आवेदन आवंटित नहीं हो सका।" : "Could not assign the application."));
      setNotice(isHi ? `${app.reference} आवंटित किया गया।` : `${app.reference} has been assigned.`);
      void load();
    } catch {
      setError(isHi ? "आवेदन आवंटित नहीं हो सका। कृपया पुनः प्रयास करें।" : "Could not assign the application. Please try again.");
    }
  }

  if (error && users.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-gutter-xl">
        <InlineErrorBanner message={error} onRetry={load} />
      </div>
    );
  }

  const officers = users.filter((u) => u.role === "officer");
  const reviewQueue = apps.filter(
    (a) => a.manualDepartmentReview || a.status === "submitted" || !a.departmentId || !a.assignedOfficer
  );
  const openCases = apps.filter(
    (a) => !["response_published", "approved", "closed"].includes(a.status)
  );
  const displayedCases = caseScope === "all_open" ? openCases : reviewQueue;

  async function runDeadlineCheck() {
    setError("");
    setNotice("");
    try {
      const r = await fetch("/api/admin/deadlines/check", { method: "POST" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setError(d.error ? translateApiMessage(d.error, lang) : (isHi ? "समय-सीमा जांच नहीं चल सकी।" : "Could not run deadline check."));
      setNotice(
        isHi
          ? `समय-सीमा जांच पूर्ण: ${d.checked} जांचे गए, ${d.sent} अलर्ट भेजे गए, ${d.overdueCount} अवधि समाप्त (${d.emailStatus})।`
          : `Deadline check complete: ${d.checked} checked, ${d.sent} alerts sent, ${d.overdueCount} overdue (${d.emailStatus}).`
      );
      void load();
    } catch {
      setError(isHi ? "समय-सीमा जांच नहीं चल सकी। कृपया पुनः प्रयास करें।" : "Could not run deadline check. Please try again.");
    }
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.dispatchEvent(new Event("rti-auth-changed"));
      window.location.href = "/";
    }
  }

  const overdueCount = stats?.overdueCount ?? 0;
  const pausedCount = stats?.pausedCount ?? 0;
  const appealsPending = stats?.appealsPending ?? 0;
  const totalApps = stats?.total ?? apps.length;
  const deptRows = (stats?.byDepartment || []).slice(0, 5);
  const maxDeptCount = Math.max(1, ...deptRows.map((d) => d.count || 0));

  return (
    <div className="flex flex-col gap-section max-w-[1180px]">
      {/* Top Utility Strip */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="inline-flex items-center gap-gutter-sm px-gutter-sm py-1 bg-light-surface-container dark:bg-dark-surface-container rounded-sm">
          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">info</span>
          <span className="font-label text-label-md">
            {isHi ? "राज्य नोडल कार्यालय · RTI One कार्यक्षेत्र" : "State Nodal Office · RTI One Workspace"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <a
            href="/dashboard/admin/authorities"
            className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md py-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md hover:border-light-outline"
          >
            <Building2 size={16} />
            <span>{t("manageAuthorities")}</span>
          </a>
          <button
            type="button"
            onClick={runDeadlineCheck}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">schedule_send</span>
            <span>{t("runDeadlineCheck")}</span>
          </button>
        </div>
      </div>

      <InlineErrorBanner message={error} onRetry={load} />
      {notice && (
        <p role="status" className="px-gutter-md py-gutter-sm bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm font-label text-label-md">
          {notice}
        </p>
      )}

      {loading && !stats ? (
        <AdminDashboardSkeleton embedded />
      ) : (
        <>
      {/* Editorial Headline */}
      <header id="overview" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 bg-coral text-on-coral border border-light-outline-variant font-label text-label-sm rounded-sm">
            <span className="material-symbols-outlined text-label-md" aria-hidden="true">priority_high</span>
            <span>{isHi ? "दैनिक प्राथमिकता" : "Daily triage"}</span>
          </span>
        </div>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance max-w-4xl">
          {isHi
            ? `आज ${overdueCount} अवधि-समाप्त प्रकरण और ${reviewQueue.length} अनआवंटित अनुरोधों पर कार्रवाई आवश्यक है`
            : `${overdueCount} overdue ${overdueCount === 1 ? "case" : "cases"} and ${reviewQueue.length} unassigned ${reviewQueue.length === 1 ? "request" : "requests"} need action today`}
        </h1>
      </header>

      {/* Asymmetric Metrics Row: 6-col Coral Overdue Block + 3-col Paused + 3-col Appeals */}
      <section aria-label="Key portal metrics" className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="md:col-span-6 bg-coral border-2 border-light-outline rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="inline-flex items-center gap-1 font-label text-label-md text-on-coral">
                <span className="material-symbols-outlined text-label-lg" aria-hidden="true">warning</span>
                <span>{isHi ? "अवधि-समाप्त वैधानिक उत्तर" : "Overdue statutory replies"}</span>
              </span>
              <p className="font-body text-body-md text-on-coral text-pretty">
                {isHi
                  ? "बिना आदेश जारी किए 30-दिन या 48-घंटे की अवधि समाप्त। पुनः आवंटित करें या प्रथम अपीलीय प्राधिकारी को भेजें।"
                  : "Past the 30-day or 48-hour clock without an issued order. Reassign or escalate to the First Appellate Authority."}
              </p>
            </div>
            <span className="font-display text-display-lg-mobile md:text-display-lg tabular-nums text-on-coral leading-none shrink-0">
              {overdueCount}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            <span className="font-label text-label-md text-on-coral">
              {isHi ? `${totalApps} कुल आवेदन` : `${totalApps} total applications`}
            </span>
            <a
              href="#assignments"
              className="inline-flex items-center gap-1 min-h-[44px] font-label text-label-lg text-on-coral hover:underline"
            >
              <span>{isHi ? "आवंटन देखें" : "Review assignments"}</span>
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_forward</span>
            </a>
          </div>
        </article>

        <article className="md:col-span-3 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">pause_circle</span>
            <h2 className="font-label text-label-md">{isHi ? "शुल्क हेतु विराम" : "Paused for fee"}</h2>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-display text-display-md-mobile md:text-display-md tabular-nums text-light-on-surface dark:text-dark-on-surface leading-none">
              {pausedCount}
            </span>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi ? "धारा 7(3) प्रतिलिपि शुल्क प्रतीक्षारत" : "Awaiting Sec 7(3) copying fee"}
            </p>
          </div>
        </article>

        <article className="md:col-span-3 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">gavel</span>
            <h2 className="font-label text-label-md">{isHi ? "सक्रिय अपीलें" : "Active appeals"}</h2>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-display text-display-md-mobile md:text-display-md tabular-nums text-light-on-surface dark:text-dark-on-surface leading-none">
              {appealsPending}
            </span>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi
                ? `${stats?.appealsTotal ?? appeals.length} कुल प्रथम अपीलें`
                : `${stats?.appealsTotal ?? appeals.length} total first appeals`}
            </p>
          </div>
        </article>
      </section>

      {/* Charts Row: Status Breakdown (5 cols) + Department Workload (7 cols) */}
      <section aria-label="Portal workload charts" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-5 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-lg">
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "प्रकरण स्थिति" : "Case status"}
            </h2>
            <span className="font-mono text-label-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {totalApps} {isHi ? "कुल" : "total"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            {(stats?.byStatus || []).map((row) => (
              <div
                key={row._id}
                className="flex items-center justify-between px-gutter-sm py-gutter-xs bg-cobalt-tint dark:bg-dark-surface-container rounded-sm"
              >
                <span className="font-label text-label-md text-on-cobalt-tint dark:text-dark-on-surface truncate">
                  {statusLabel(row._id, lang)}
                </span>
                <span className="font-mono text-label-md tabular-nums text-on-cobalt-tint dark:text-dark-on-surface">
                  {row.count}
                </span>
              </div>
            ))}
            {(!stats?.byStatus || stats.byStatus.length === 0) && (
              <p className="col-span-2 font-body text-body-md text-light-on-surface-variant">
                {t("noAppsYet")}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              {isHi ? "विभाग कार्यभार" : "Department workload"}
            </h2>
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isHi ? "विभागानुसार खुले प्रकरण" : "Open cases by wing"}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {deptRows.map((row) => (
              <div key={row._id} className="grid grid-cols-12 items-center gap-gutter-sm">
                <span className="col-span-5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {row._id || (isHi ? "अनआवंटित" : "Unassigned")}
                </span>
                <div className="col-span-6 h-3 bg-light-surface-container dark:bg-dark-surface-container rounded-sm overflow-hidden">
                  <div
                    className="motion-progress-bar h-full origin-left bg-electric-cobalt"
                    style={{ "--motion-progress": Math.max(0, (row.count || 0) / maxDeptCount) }}
                    initial={reduced ? false : { scaleX: 0 }}
                    animate={{ scaleX: Math.max(0, (row.count || 0) / maxDeptCount) }}
                    transition={motionTokens.deliberate}
                  />
                </div>
                <span className="col-span-1 text-right font-mono text-label-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {row.count}
                </span>
              </div>
            ))}
            {deptRows.length === 0 && (
              <p className="font-body text-body-md text-light-on-surface-variant">
                {isHi ? "अभी कोई विभाग डेटा नहीं है।" : "No department data yet."}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Assignment Table */}
      <section id="assignments" aria-labelledby="assignments-heading" className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <h2 id="assignments-heading" className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {t("caseReassignTitle")}
          </h2>

          <div className="inline-flex items-center bg-light-surface-container dark:bg-dark-surface-container p-1 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={caseScope === "review"}
              onClick={() => setCaseScope("review")}
              className={`min-h-[44px] px-gutter-md rounded-sm font-label text-label-md ${
                caseScope === "review"
                  ? "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline"
                  : "text-light-on-surface-variant"
              }`}
            >
              {t("needsAssignment")} ({reviewQueue.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={caseScope === "all_open"}
              onClick={() => setCaseScope("all_open")}
              className={`min-h-[44px] px-gutter-md rounded-sm font-label text-label-md ${
                caseScope === "all_open"
                  ? "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline"
                  : "text-light-on-surface-variant"
              }`}
            >
              {t("allOpenCases")} ({openCases.length})
            </button>
          </div>
        </div>

        <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b-2 border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container">
                <th className="p-4 font-label text-label-md">{isHi ? "प्रकरण" : "Case"}</th>
                <th className="p-4 font-label text-label-md">{isHi ? "AI अनुशंसा" : "AI recommendation"}</th>
                <th className="p-4 font-label text-label-md">{isHi ? "विभाग" : "Department"}</th>
                <th className="p-4 font-label text-label-md">{isHi ? "PIO (अधिकारी)" : "PIO (Officer)"}</th>
                <th className="p-4 font-label text-label-md">{isHi ? "आवंटित करें" : "Assign"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {displayedCases.map((app) => (
                <AssignRow
                  key={app._id}
                  app={app}
                  departments={departments.filter((d) => d.active)}
                  officers={officers}
                  onAssign={assignApplication}
                />
              ))}
              {!displayedCases.length && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-light-on-surface-variant">
                    {isHi ? "इस फ़िल्टर से कोई आवेदन मेल नहीं खाता।" : "No applications match this filter."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Staff & Users Section */}
      <section id="staff" className="grid gap-gutter-lg lg:grid-cols-[380px_1fr]">
        <CreateStaff authorities={authorities} departments={departments} onCreate={createStaff} />
        <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm overflow-hidden">
          <div className="border-b border-light-outline-variant p-gutter-lg">
            <h2 className="font-headline text-headline-sm">{t("usersPiosFaas")}</h2>
            <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
              {lang === "hi" ? "भूमिकाएं, सार्वजनिक प्राधिकरण और विभाग आवंटित करें।" : "Assign roles, public authorities, and departments."}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-light-surface-container dark:bg-dark-surface-container text-xs uppercase">
                <tr>
                  <th className="p-4">{isHi ? "उपयोगकर्ता" : "User"}</th>
                  <th className="p-4">{isHi ? "भूमिका" : "Role"}</th>
                  <th className="p-4">{isHi ? "प्राधिकरण" : "Authority"}</th>
                  <th className="p-4">{isHi ? "विभाग" : "Department"}</th>
                  <th className="p-4">{isHi ? "सहेजें" : "Save"}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <UserRow
                    key={user._id}
                    user={user}
                    authorities={authorities}
                    departments={departments}
                    save={update}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </section>

      {/* First Appeals Overview */}
      <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm overflow-hidden">
        <div className="border-b border-light-outline-variant p-gutter-lg">
          <h2 className="font-headline text-headline-sm">{t("firstAppealsOverview")}</h2>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            {isHi
              ? "धारा 19 प्रथम अपीलों की परिचालन स्थिति (प्राधिकरण के FAA द्वारा विशेष रूप से निर्णित)।"
              : "Operational visibility into Section 19 first appeals (decided exclusively by the authority's FAA)."}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-light-surface-container dark:bg-dark-surface-container text-xs uppercase">
              <tr>
                <th className="p-4">{isHi ? "अपील" : "Appeal"}</th>
                <th className="p-4">{isHi ? "प्राधिकरण" : "Authority"}</th>
                <th className="p-4">{isHi ? "स्थिति" : "Status"}</th>
                <th className="p-4">{isHi ? "निर्णय अवधि" : "Decision window"}</th>
              </tr>
            </thead>
            <tbody>
              {appeals.map((appeal) => (
                <tr key={appeal._id} className="border-t border-light-outline-variant">
                  <td className="p-4">
                    <p className="font-mono text-xs font-bold text-electric-cobalt">{appeal.reference}</p>
                    <p className="text-xs text-light-on-surface-variant">{appeal.application?.reference}</p>
                  </td>
                  <td className="p-4 text-xs">{appeal.authority?.name || "—"}</td>
                  <td className="p-4 text-xs">{statusLabel(appeal.status, lang)}</td>
                  <td className="p-4 text-xs">
                    {appeal.deadline?.completed
                      ? t("completed")
                      : appeal.deadline?.isOverdue
                      ? t("overdue")
                      : `${appeal.deadline?.days || 30} ${t("appealDays")}`}
                  </td>
                </tr>
              ))}
              {!appeals.length && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-light-on-surface-variant">
                    {isHi ? "अभी तक कोई प्रथम अपील दायर नहीं हुई है।" : "No first appeals filed yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}
    </div>
  );
}

function CreateStaff({ authorities, departments, onCreate }) {
  const { lang } = useLang();
  const isHi = lang === "hi";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [role, setRole] = useState("officer");
  const [authority, setAuthority] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  const activeAuthorities = authorities.filter((a) => a.active);
  const matchingDepts = departments.filter(
    (d) => d.active && String(d.authority?._id || d.authority) === authority
  );

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = e.currentTarget;
    const f = new FormData(form);
    const payload = {
      name: f.get("name"),
      email: f.get("email"),
      password: f.get("password"),
      role,
      authority,
      departmentId: role === "officer" ? departmentId : undefined,
    };
    try {
      await onCreate(payload);
      form.reset();
      setAuthority("");
      setDepartmentId("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card h-fit p-6">
      <div className="flex items-center gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
          <UserPlus size={20} />
        </span>
        <div>
          <h2 className="font-bold text-navy">{isHi ? "PIO या FAA जोड़ें" : "Add PIO or FAA"}</h2>
          <p className="text-sm text-slate-500">{isHi ? "अधिकृत अधिकारी या FAA खाता बनाता है।" : "Creates an authorised officer or FAA account."}</p>
        </div>
      </div>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <label className="label">
          {isHi ? "भूमिका" : "Role"}
          <select
            className="field"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setDepartmentId("");
            }}
          >
            <option value="officer">{isHi ? "PIO (अधिकारी)" : "PIO (Officer)"}</option>
            <option value="faa">{isHi ? "FAA (प्रथम अपीलीय प्राधिकारी)" : "FAA (First Appellate Authority)"}</option>
          </select>
        </label>
        <label className="label">
          {isHi ? "पूरा नाम" : "Full name"}
          <input className="field" name="name" minLength="2" maxLength="100" required />
        </label>
        <label className="label">
          {isHi ? "आधिकारिक ईमेल" : "Official email"}
          <input className="field" name="email" type="email" required />
        </label>
        <label className="label">
          {isHi ? "सार्वजनिक प्राधिकरण" : "Public Authority"}
          <select
            className="field"
            value={authority}
            onChange={(e) => {
              setAuthority(e.target.value);
              setDepartmentId("");
            }}
            required
          >
            <option value="">{isHi ? "प्राधिकरण चुनें" : "Select authority"}</option>
            {activeAuthorities.map((a) => (
              <option key={a._id} value={a._id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        {role === "officer" && (
          <label className="label">
            {isHi ? "विभाग" : "Department"}
            <select
              className="field"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              required
            >
              <option value="">{isHi ? "विभाग चुनें" : "Select department"}</option>
              {matchingDepts.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="label">
          {isHi ? "अस्थायी पासवर्ड" : "Temporary password"}
          <input className="field" name="password" type="password" minLength="10" required />
        </label>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <button className="btn-primary w-full" disabled={busy}>
          <UserPlus size={16} />
          {busy ? (isHi ? "बन रहा है…" : "Creating…") : (isHi ? "खाता बनाएं" : "Create account")}
        </button>
      </form>
    </section>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="card p-5">
      <Icon className="text-teal" size={20} />
      <p className="mt-3 text-2xl font-bold text-navy">{value ?? "—"}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}

function StatusChart({ title, rows, empty }) {
  const reduced = useReducedMotion();
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-semibold text-foreground">{title}</h2>
      {rows.length ? <ul className="mt-5 space-y-4">{rows.map((row) => <li key={row.label}>
        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="truncate text-muted-foreground">{row.label}</span><span className="font-semibold tabular-nums">{row.value}</span></div>
        <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${row.label}: ${row.value}`}><m.div className="motion-progress-bar h-full origin-left rounded-full bg-primary" style={{ "--motion-progress": Math.max(0.03, row.value / max) }} initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: Math.max(0.03, row.value / max) }} transition={motionTokens.deliberate} /></div>
      </li>)}</ul> : <p className="mt-5 text-sm text-muted-foreground">{empty}</p>}
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">{rows.reduce((sum, row) => sum + row.value, 0)} · {title}</p>
    </section>
  );
}

function UserRow({ user, authorities, departments, save }) {
  const { lang } = useLang();
  const isHi = lang === "hi";
  const [role, setRole] = useState(user.role);
  const [authority, setAuthority] = useState(String(user.authority?._id || user.authority || ""));
  const [departmentId, setDepartmentId] = useState(String(user.departmentId?._id || user.departmentId || ""));

  useEffect(() => {
    setRole(user.role);
    setAuthority(String(user.authority?._id || user.authority || ""));
    setDepartmentId(String(user.departmentId?._id || user.departmentId || ""));
  }, [user._id, user.role, user.authority, user.departmentId]);

  const matchingDepts = departments.filter(
    (d) => String(d.authority?._id || d.authority) === authority
  );

  return (
    <tr className="border-t">
      <td className="p-4">
        <p className="font-medium">{user.name}</p>
        <p className="text-xs text-slate-500">{user.email}</p>
      </td>
      <td className="p-4">
        <select
          aria-label={`Role for ${user.name}`}
          className="rounded border p-2"
          value={role}
          onChange={(e) => {
            const next = e.target.value;
            setRole(next);
            if (next !== "officer") setDepartmentId("");
            if (next !== "officer" && next !== "faa") setAuthority("");
          }}
        >
          <option value="citizen">{isHi ? "नागरिक" : "Citizen"}</option>
          <option value="officer">{isHi ? "PIO (अधिकारी)" : "PIO (Officer)"}</option>
          <option value="faa">FAA</option>
          <option value="admin">{isHi ? "प्रशासक" : "Admin"}</option>
        </select>
      </td>
      <td className="p-4">
        {role === "officer" || role === "faa" ? (
          <select
            aria-label={`Authority for ${user.name}`}
            className="max-w-48 rounded border p-2"
            value={authority}
            onChange={(e) => {
              setAuthority(e.target.value);
              setDepartmentId("");
            }}
          >
            <option value="">{isHi ? "प्राधिकरण चुनें" : "Select authority"}</option>
            {authorities.map((a) => (
              <option key={a._id} value={a._id}>
                {a.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        )}
      </td>
      <td className="p-4">
        {role === "officer" ? (
          <select
            aria-label={`Department for ${user.name}`}
            className="max-w-44 rounded border p-2"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
          >
            <option value="">{isHi ? "विभाग चुनें" : "Select department"}</option>
            {matchingDepts.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        )}
      </td>
      <td className="p-4">
        <button
          onClick={() => save(user, role, authority, departmentId)}
          className="btn-primary !py-2"
        >
          {isHi ? "सहेजें" : "Save"}
        </button>
      </td>
    </tr>
  );
}

function AssignRow({ app, departments, officers, onAssign }) {
  const { lang } = useLang();
  const isHi = lang === "hi";
  const [departmentId, setDepartmentId] = useState(
    String(app.departmentId?._id || app.departmentId || "")
  );
  const [officerId, setOfficerId] = useState(
    String(app.assignedOfficer?._id || app.assignedOfficer || "")
  );

  useEffect(() => {
    setDepartmentId(String(app.departmentId?._id || app.departmentId || ""));
    setOfficerId(String(app.assignedOfficer?._id || app.assignedOfficer || ""));
  }, [app._id, app.departmentId, app.assignedOfficer]);

  const matchingOfficers = officers.filter(
    (o) => departmentId && String(o.departmentId?._id || o.departmentId) === departmentId
  );

  return (
    <tr className="border-t">
      <td className="p-4">
        <p className="font-mono text-xs font-bold text-emerald-700">{app.reference}</p>
        <p className="font-medium text-navy">{app.subject}</p>
        <p className="text-xs capitalize text-slate-500">{statusLabel(app.status, lang)}</p>
      </td>
      <td className="p-4 text-xs text-slate-600">
        <p className="font-semibold">{app.recommendedDepartment || (isHi ? "कोई नहीं" : "None")}</p>
        {typeof app.aiConfidence === "number" && (
          <p>{Math.round(app.aiConfidence * 100)}% {isHi ? "विश्वास" : "confidence"}</p>
        )}
      </td>
      <td className="p-4">
        <select
          aria-label={`Department for ${app.reference}`}
          className="max-w-56 rounded border p-2"
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value);
            setOfficerId("");
          }}
        >
          <option value="">{isHi ? "विभाग चुनें" : "Select department"}</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>
              {d.authority?.name ? `${d.authority.name} — ` : ""}
              {d.name}
            </option>
          ))}
        </select>
      </td>
      <td className="p-4">
        <select
          aria-label={`Officer for ${app.reference}`}
          className="rounded border p-2"
          value={officerId}
          onChange={(e) => setOfficerId(e.target.value)}
        >
          <option value="">{isHi ? "अनआवंटित" : "Unassigned"}</option>
          {matchingOfficers.map((o) => (
            <option key={o._id} value={o._id}>
              {o.name}
            </option>
          ))}
        </select>
      </td>
      <td className="p-4">
        <button
          disabled={!departmentId}
          onClick={() => onAssign(app, departmentId, officerId)}
          className="btn-primary !py-2"
        >
          {isHi ? "आवंटित करें" : "Assign"}
        </button>
      </td>
    </tr>
  );
}
