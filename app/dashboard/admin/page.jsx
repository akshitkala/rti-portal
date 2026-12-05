"use client";
import { useEffect, useState } from "react";
import { BarChart3, Building2, LogOut, Shield, UserPlus, Users } from "lucide-react";
import { useLang } from "@/components/language-switcher";
import { statusLabel, translateApiMessage } from "@/lib/i18n";

export default function Admin() {
  const { lang, t } = useLang();
  const [users, setUsers] = useState([]);
  const [authorities, setAuthorities] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState(null);
  const [apps, setApps] = useState([]);
  const [appeals, setAppeals] = useState([]);
  const [caseScope, setCaseScope] = useState("review");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    try {
      const [u, a, p, au, dp, ap] = await Promise.all([
        fetch("/api/admin/users", { cache: "no-store" }),
        fetch("/api/admin/analytics", { cache: "no-store" }),
        fetch("/api/applications", { cache: "no-store" }),
        fetch("/api/admin/authorities", { cache: "no-store" }),
        fetch("/api/admin/departments", { cache: "no-store" }),
        fetch("/api/appeals", { cache: "no-store" }),
      ]);
      if (!u.ok || !a.ok) return setError(translateApiMessage("Administrator access is required.", lang));
      setUsers((await u.json()).users);
      setStats(await a.json());
      if (p.ok) setApps((await p.json()).applications || []);
      if (au.ok) setAuthorities((await au.json()).authorities || []);
      if (dp.ok) setDepartments((await dp.json()).departments || []);
      if (ap.ok) setAppeals((await ap.json()).appeals || []);
    } catch {
      setError("Could not load administration data. Please refresh and try again.");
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
      if (!r.ok) return setError(d.error || "Could not update the user.");
      setNotice(`${user.name}'s access has been updated.`);
      void load();
    } catch {
      setError("Could not update the user. Please try again.");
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
      throw new Error("Could not create account. Please try again.");
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || "Could not create account.");
    setNotice(`${d.user.name} has been added (${d.user.role === "faa" ? "FAA" : "PIO"}).`);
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
      if (!r.ok) return setError(d.error || "Could not assign the application.");
      setNotice(`${app.reference} has been assigned.`);
      void load();
    } catch {
      setError("Could not assign the application. Please try again.");
    }
  }

  if (error && users.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12">
        <div className="card p-6 text-red-700">{error}</div>
      </main>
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
      if (!r.ok) return setError(d.error || "Could not run deadline check.");
      setNotice(
        `Deadline check complete: ${d.checked} checked, ${d.sent} alerts sent, ${d.overdueCount} overdue (${d.emailStatus}).`
      );
      void load();
    } catch {
      setError("Could not run deadline check. Please try again.");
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

  return (
    <main className="mx-auto max-w-7xl px-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a href="/dashboard" className="text-sm font-medium text-teal">
          {t("backPortal")}
        </a>
        <div className="flex flex-wrap items-center gap-3">
          <a href="/dashboard/admin/authorities" className="btn-secondary">
            <Building2 size={16} /> {t("manageAuthorities")}
          </a>
          <button type="button" onClick={logout} className="btn-secondary">
            <LogOut size={16} /> {t("signOut")}
          </button>
        </div>
      </div>
      <h1 className="mt-3 text-3xl font-bold text-navy">{t("adminTitle")}</h1>
      <p className="mt-1 text-slate-600">
        {t("adminSub")}
      </p>
      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}
      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric icon={BarChart3} label="Applications" value={stats?.total} />
        <Metric icon={Users} label="Registered users" value={stats?.users} />
        <Metric icon={Shield} label="Overdue / Deemed Refusal" value={stats?.overdueCount ?? 0} />
        <Metric icon={Building2} label="Open First Appeals" value={stats?.appealsPending ?? 0} />
      </section>
      <section className="mt-6 grid gap-4 lg:grid-cols-2" aria-label={lang === "hi" ? "आवेदन स्थिति सारांश" : "Application status summary"}>
        <StatusChart title={lang === "hi" ? "स्थिति के अनुसार आवेदन" : "Applications by status"} rows={(stats?.byStatus || []).map((row) => ({ label: statusLabel(row._id, lang), value: row.count }))} empty={lang === "hi" ? "अभी कोई आवेदन नहीं" : "No applications yet"} />
        <StatusChart title={lang === "hi" ? "विभाग के अनुसार आवेदन" : "Applications by department"} rows={(stats?.byDepartment || []).slice(0, 5).map((row) => ({ label: row._id, value: row.count }))} empty={lang === "hi" ? "अभी विभागीय डेटा नहीं" : "No department data yet"} />
      </section>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Paused on fee notice: {stats?.pausedCount ?? 0} · Total first appeals: {stats?.appealsTotal ?? 0}
        </p>
        <button type="button" onClick={runDeadlineCheck} className="btn-secondary text-xs">
          {t("runDeadlineCheck")}
        </button>
      </div>
      <section className="mt-7 grid gap-7 lg:grid-cols-[380px_1fr]">
        <CreateStaff authorities={authorities} departments={departments} onCreate={createStaff} />
        <section className="card overflow-hidden">
          <div className="border-b p-5">
            <h2 className="font-bold text-navy">{t("usersPiosFaas")}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {lang === "hi" ? "भूमिकाएं, सार्वजनिक प्राधिकरण और विभाग आवंटित करें।" : "Assign roles, public authorities, and departments."}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Authority</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Save</th>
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
      <section className="card mt-7 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
          <div>
            <h2 className="font-bold text-navy">{t("caseReassignTitle")}</h2>
            <p className="mt-1 text-sm text-slate-500">
              Assign manual-review cases or reassign open applications across active departments and PIOs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCaseScope("review")}
              className={caseScope === "review" ? "btn-primary text-xs" : "btn-secondary text-xs"}
            >
              {t("needsAssignment")} ({reviewQueue.length})
            </button>
            <button
              type="button"
              onClick={() => setCaseScope("all_open")}
              className={caseScope === "all_open" ? "btn-primary text-xs" : "btn-secondary text-xs"}
            >
              {t("allOpenCases")} ({openCases.length})
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Case</th>
                <th className="p-4">AI recommendation</th>
                <th className="p-4">Department</th>
                <th className="p-4">PIO (Officer)</th>
                <th className="p-4">Assign</th>
              </tr>
            </thead>
            <tbody>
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
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    No applications match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card mt-7 overflow-hidden">
        <div className="border-b p-5">
          <h2 className="font-bold text-navy">{t("firstAppealsOverview")}</h2>
          <p className="mt-1 text-sm text-slate-500">
            Operational visibility into Section 19 first appeals (decided exclusively by the authority&apos;s FAA).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Appeal</th>
                <th className="p-4">Authority</th>
                <th className="p-4">Status</th>
                <th className="p-4">Decision window</th>
              </tr>
            </thead>
            <tbody>
              {appeals.map((appeal) => (
                <tr key={appeal._id} className="border-t">
                  <td className="p-4">
                    <p className="font-mono text-xs font-bold text-teal">{appeal.reference}</p>
                    <p className="text-xs text-slate-600">{appeal.application?.reference}</p>
                  </td>
                  <td className="p-4 text-xs">{appeal.authority?.name || "—"}</td>
                  <td className="p-4 text-xs">{statusLabel(appeal.status, lang)}</td>
                  <td className="p-4 text-xs">
                    {appeal.deadline?.completed
                      ? "Completed"
                      : appeal.deadline?.isOverdue
                        ? "Overdue"
                        : `${appeal.deadline?.days || 30} days`}
                  </td>
                </tr>
              ))}
              {!appeals.length && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-slate-500">
                    No first appeals filed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function CreateStaff({ authorities, departments, onCreate }) {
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
          <h2 className="font-bold text-navy">Add PIO or FAA</h2>
          <p className="text-sm text-slate-500">Creates an authorised officer or FAA account.</p>
        </div>
      </div>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <label className="label">
          Role
          <select
            className="field"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setDepartmentId("");
            }}
          >
            <option value="officer">PIO (Officer)</option>
            <option value="faa">FAA (First Appellate Authority)</option>
          </select>
        </label>
        <label className="label">
          Full name
          <input className="field" name="name" minLength="2" maxLength="100" required />
        </label>
        <label className="label">
          Official email
          <input className="field" name="email" type="email" required />
        </label>
        <label className="label">
          Public Authority
          <select
            className="field"
            value={authority}
            onChange={(e) => {
              setAuthority(e.target.value);
              setDepartmentId("");
            }}
            required
          >
            <option value="">Select authority</option>
            {activeAuthorities.map((a) => (
              <option key={a._id} value={a._id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        {role === "officer" && (
          <label className="label">
            Department
            <select
              className="field"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              required
            >
              <option value="">Select department</option>
              {matchingDepts.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="label">
          Temporary password
          <input className="field" name="password" type="password" minLength="10" required />
        </label>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <button className="btn-primary w-full" disabled={busy}>
          <UserPlus size={16} />
          {busy ? "Creating…" : "Create account"}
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
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-semibold text-foreground">{title}</h2>
      {rows.length ? <ul className="mt-5 space-y-4">{rows.map((row) => <li key={row.label}>
        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="truncate text-muted-foreground">{row.label}</span><span className="font-semibold tabular-nums">{row.value}</span></div>
        <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${row.label}: ${row.value}`}><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.max(3, (row.value / max) * 100)}%` }} /></div>
      </li>)}</ul> : <p className="mt-5 text-sm text-muted-foreground">{empty}</p>}
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">{rows.reduce((sum, row) => sum + row.value, 0)} · {title}</p>
    </section>
  );
}

function UserRow({ user, authorities, departments, save }) {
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
          <option value="citizen">Citizen</option>
          <option value="officer">PIO (Officer)</option>
          <option value="faa">FAA</option>
          <option value="admin">Admin</option>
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
            <option value="">Select authority</option>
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
            <option value="">Select department</option>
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
          Save
        </button>
      </td>
    </tr>
  );
}

function AssignRow({ app, departments, officers, onAssign }) {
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
        <p className="text-xs capitalize text-slate-500">{app.status.replaceAll("_", " ")}</p>
      </td>
      <td className="p-4 text-xs text-slate-600">
        <p className="font-semibold">{app.recommendedDepartment || "None"}</p>
        {typeof app.aiConfidence === "number" && (
          <p>{Math.round(app.aiConfidence * 100)}% confidence</p>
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
          <option value="">Select department</option>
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
          <option value="">Unassigned</option>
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
          Assign
        </button>
      </td>
    </tr>
  );
}
