"use client";
import { useEffect, useState } from "react";

export default function AuthoritiesAdminPage() {
  const [authorities, setAuthorities] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [authForm, setAuthForm] = useState({ name: "", address: "", subjectTags: "" });
  const [deptForm, setDeptForm] = useState({ authority: "", name: "", description: "" });

  async function load() {
    const [aRes, dRes] = await Promise.all([
      fetch("/api/admin/authorities"),
      fetch("/api/admin/departments"),
    ]);
    if (!aRes.ok || !dRes.ok) {
      setError("Could not load authorities and departments.");
      return;
    }
    setAuthorities((await aRes.json()).authorities || []);
    setDepartments((await dRes.json()).departments || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function createAuthority(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const tags = authForm.subjectTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const r = await fetch("/api/admin/authorities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: authForm.name, address: authForm.address, subjectTags: tags }),
    });
    const d = await r.json();
    if (!r.ok) return setError(d.error || "Could not create authority.");
    setAuthForm({ name: "", address: "", subjectTags: "" });
    setNotice(`Authority "${d.authority.name}" created.`);
    void load();
  }

  async function updateAuthority(id, patch) {
    setError("");
    setNotice("");
    const r = await fetch("/api/admin/authorities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const d = await r.json();
    if (!r.ok) return setError(d.error || "Could not update authority.");
    setNotice(`Authority "${d.authority.name}" updated.`);
    void load();
  }

  async function createDepartment(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const r = await fetch("/api/admin/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(deptForm),
    });
    const d = await r.json();
    if (!r.ok) return setError(d.error || "Could not create department.");
    setDeptForm({ authority: "", name: "", description: "" });
    setNotice(`Department "${d.department.name}" created.`);
    void load();
  }

  async function updateDepartment(id, patch) {
    setError("");
    setNotice("");
    const r = await fetch("/api/admin/departments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const d = await r.json();
    if (!r.ok) return setError(d.error || "Could not update department.");
    setNotice(`Department "${d.department.name}" updated.`);
    void load();
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-8">
      <a href="/dashboard/admin" className="text-sm font-medium text-teal">
        ← Back to Administration
      </a>
      <h1 className="mt-3 text-3xl font-bold text-navy">Authorities &amp; Departments</h1>
      <p className="mt-1 text-slate-600">
        Create, edit, and deactivate public authorities and their departments.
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

      <section className="mt-7 grid gap-7 lg:grid-cols-2">
        <form onSubmit={createAuthority} className="card space-y-4 p-6">
          <h2 className="text-lg font-bold text-navy">New Public Authority</h2>
          <label className="label">
            Authority name
            <input
              className="field"
              value={authForm.name}
              onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
              required
              minLength={2}
            />
          </label>
          <label className="label">
            Address
            <input
              className="field"
              value={authForm.address}
              onChange={(e) => setAuthForm({ ...authForm, address: e.target.value })}
            />
          </label>
          <label className="label">
            Subject tags (comma-separated)
            <input
              className="field"
              value={authForm.subjectTags}
              onChange={(e) => setAuthForm({ ...authForm, subjectTags: e.target.value })}
              placeholder="taxation, customs, gst"
            />
          </label>
          <button className="btn-primary">Create authority</button>
        </form>

        <form onSubmit={createDepartment} className="card space-y-4 p-6">
          <h2 className="text-lg font-bold text-navy">New Department</h2>
          <label className="label">
            Public Authority
            <select
              className="field"
              value={deptForm.authority}
              onChange={(e) => setDeptForm({ ...deptForm, authority: e.target.value })}
              required
            >
              <option value="">Select authority</option>
              {authorities
                .filter((a) => a.active)
                .map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="label">
            Department name
            <input
              className="field"
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              required
              minLength={2}
            />
          </label>
          <label className="label">
            Description
            <input
              className="field"
              value={deptForm.description}
              onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
            />
          </label>
          <button className="btn-primary">Create department</button>
        </form>
      </section>

      <section className="card mt-7 overflow-hidden">
        <div className="border-b p-5">
          <h2 className="font-bold text-navy">Public Authorities</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Address</th>
                <th className="p-4">Subject tags</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {authorities.map((auth) => (
                <AuthorityRow key={auth._id} auth={auth} onSave={updateAuthority} />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card mt-7 overflow-hidden">
        <div className="border-b p-5">
          <h2 className="font-bold text-navy">Departments</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Authority</th>
                <th className="p-4">Name</th>
                <th className="p-4">Description</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((dept) => (
                <DepartmentRow key={dept._id} dept={dept} onSave={updateDepartment} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function AuthorityRow({ auth, onSave }) {
  const [name, setName] = useState(auth.name);
  const [address, setAddress] = useState(auth.address || "");
  const [tags, setTags] = useState((auth.subjectTags || []).join(", "));

  return (
    <tr className="border-t">
      <td className="p-4">
        <input className="rounded border p-2" value={name} onChange={(e) => setName(e.target.value)} />
      </td>
      <td className="p-4">
        <input className="rounded border p-2" value={address} onChange={(e) => setAddress(e.target.value)} />
      </td>
      <td className="p-4">
        <input className="rounded border p-2" value={tags} onChange={(e) => setTags(e.target.value)} />
      </td>
      <td className="p-4">
        <span className={`status ${auth.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>
          {auth.active ? "Active" : "Inactive"}
        </span>
      </td>
      <td className="flex gap-2 p-4">
        <button
          onClick={() =>
            onSave(auth._id, {
              name,
              address,
              subjectTags: tags.split(",").map((t) => t.trim()).filter(Boolean),
            })
          }
          className="btn-primary !py-2"
        >
          Save
        </button>
        <button
          onClick={() => onSave(auth._id, { active: !auth.active })}
          className="btn-secondary !py-2"
        >
          {auth.active ? "Deactivate" : "Reactivate"}
        </button>
      </td>
    </tr>
  );
}

function DepartmentRow({ dept, onSave }) {
  const [name, setName] = useState(dept.name);
  const [description, setDescription] = useState(dept.description || "");

  return (
    <tr className="border-t">
      <td className="p-4 text-slate-600">{dept.authority?.name || "—"}</td>
      <td className="p-4">
        <input className="rounded border p-2" value={name} onChange={(e) => setName(e.target.value)} />
      </td>
      <td className="p-4">
        <input className="rounded border p-2" value={description} onChange={(e) => setDescription(e.target.value)} />
      </td>
      <td className="p-4">
        <span className={`status ${dept.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>
          {dept.active ? "Active" : "Inactive"}
        </span>
      </td>
      <td className="flex gap-2 p-4">
        <button onClick={() => onSave(dept._id, { name, description })} className="btn-primary !py-2">
          Save
        </button>
        <button onClick={() => onSave(dept._id, { active: !dept.active })} className="btn-secondary !py-2">
          {dept.active ? "Deactivate" : "Reactivate"}
        </button>
      </td>
    </tr>
  );
}
