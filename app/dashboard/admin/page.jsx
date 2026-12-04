"use client";
import { useEffect, useState } from "react";
import { BarChart3, Building2, Shield, UserPlus, Users } from "lucide-react";

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [authorities, setAuthorities] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState(null);
  const [apps, setApps] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    const [u, a, p, au, dp] = await Promise.all([
      fetch("/api/admin/users"),
      fetch("/api/admin/analytics"),
      fetch("/api/applications"),
      fetch("/api/admin/authorities"),
      fetch("/api/admin/departments"),
    ]);
    if (!u.ok || !a.ok) return setError("Administrator access is required.");
    setUsers((await u.json()).users);
    setStats(await a.json());
    if (p.ok) setApps((await p.json()).applications || []);
    if (au.ok) setAuthorities((await au.json()).authorities || []);
    if (dp.ok) setDepartments((await dp.json()).departments || []);
  };

  useEffect(() => {
    void load();
  }, []);

  async function update(user, role, authority, departmentId) {
    setError("");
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
    const d = await r.json();
    if (!r.ok) return setError(d.error || "Could not update the user.");
    setNotice(`${user.name}'s access has been updated.`);
    void load();
  }

  async function createStaff(form) {
    setError("");
    setNotice("");
    const r = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Could not create account.");
    setNotice(`${d.user.name} has been added (${d.user.role === "faa" ? "FAA" : "PIO"}).`);
    void load();
  }

  async function assignApplication(app, departmentId, assignedOfficer) {
    setError("");
    setNotice("");
    const payload = { departmentId };
    if (assignedOfficer) payload.assignedOfficer = assignedOfficer;
    if (app.status === "submitted" && departmentId) payload.status = "assigned";
    const r = await fetch(`/api/applications/${app._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await r.json();
    if (!r.ok) return setError(d.error || "Could not assign the application.");
    setNotice(`${app.reference} has been assigned.`);
    void load();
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

  return (
    <main className="mx-auto max-w-7xl px-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a href="/dashboard" className="text-sm font-medium text-teal">
          ← Portal
        </a>
        <a href="/dashboard/admin/authorities" className="btn-secondary">
          <Building2 size={16} /> Manage Authorities &amp; Departments
        </a>
      </div>
      <h1 className="mt-3 text-3xl font-bold text-navy">Administration</h1>
      <p className="mt-1 text-slate-600">
        Manage access, authorities, departments, assignments, and operational visibility.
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
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <Metric icon={BarChart3} label="Applications" value={stats?.total} />
        <Metric icon={Users} label="Registered users" value={stats?.users} />
        <Metric icon={Shield} label="Response states" value={stats?.byStatus.length} />
      </section>
      <section className="mt-7 grid gap-7 lg:grid-cols-[380px_1fr]">
        <CreateStaff authorities={authorities} departments={departments} onCreate={createStaff} />
        <section className="card overflow-hidden">
          <div className="border-b p-5">
            <h2 className="font-bold text-navy">Users, PIOs &amp; FAAs</h2>
            <p className="mt-1 text-sm text-slate-500">
              Assign roles, public authorities, and departments.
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
        <div className="border-b p-5">
          <h2 className="font-bold text-navy">Cases needing department or PIO assignment</h2>
          <p className="mt-1 text-sm text-slate-500">
            Includes manual-review submissions and unassigned cases.
          </p>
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
              {reviewQueue.map((app) => (
                <AssignRow
                  key={app._id}
                  app={app}
                  departments={departments.filter((d) => d.active)}
                  officers={officers}
                  onAssign={assignApplication}
                />
              ))}
              {!reviewQueue.length && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    All applications have a department and officer assigned.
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

function UserRow({ user, authorities, departments, save }) {
  const [role, setRole] = useState(user.role);
  const [authority, setAuthority] = useState(String(user.authority?._id || user.authority || ""));
  const [departmentId, setDepartmentId] = useState(String(user.departmentId?._id || user.departmentId || ""));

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
