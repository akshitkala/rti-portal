"use client";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLang } from "@/components/language-switcher";
import { translateApiMessage } from "@/lib/i18n";

export default function AuthoritiesAdminPage() {
  const { lang, t } = useLang();
  const [authorities, setAuthorities] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [authForm, setAuthForm] = useState({ name: "", address: "", subjectTags: "" });
  const [deptForm, setDeptForm] = useState({ authority: "", name: "", description: "" });

  async function load() {
    try {
      const [aRes, dRes] = await Promise.all([
        fetch("/api/admin/authorities", { cache: "no-store" }),
        fetch("/api/admin/departments", { cache: "no-store" }),
      ]);
      if (!aRes.ok || !dRes.ok) {
        setError(translateApiMessage("Could not load authorities and departments.", lang));
        return;
      }
      setAuthorities((await aRes.json()).authorities || []);
      setDepartments((await dRes.json()).departments || []);
    } catch {
      setError(translateApiMessage("Could not load authorities and departments.", lang));
    }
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
    try {
      const r = await fetch("/api/admin/authorities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: authForm.name, address: authForm.address, subjectTags: tags }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setError(d.error || "Could not create authority.");
      setAuthForm({ name: "", address: "", subjectTags: "" });
      setNotice(`Authority "${d.authority.name}" created.`);
      void load();
    } catch {
      setError("Could not create authority. Please try again.");
    }
  }

  async function updateAuthority(id, patch) {
    setError("");
    setNotice("");
    try {
      const r = await fetch("/api/admin/authorities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setError(d.error || "Could not update authority.");
      setNotice(`Authority "${d.authority.name}" updated.`);
      void load();
    } catch {
      setError("Could not update authority. Please try again.");
    }
  }

  async function createDepartment(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const r = await fetch("/api/admin/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(deptForm),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setError(d.error || "Could not create department.");
      setDeptForm({ authority: "", name: "", description: "" });
      setNotice(`Department "${d.department.name}" created.`);
      void load();
    } catch {
      setError("Could not create department. Please try again.");
    }
  }

  async function updateDepartment(id, patch) {
    setError("");
    setNotice("");
    try {
      const r = await fetch("/api/admin/departments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setError(d.error || "Could not update department.");
      setNotice(`Department "${d.department.name}" updated.`);
      void load();
    } catch {
      setError("Could not update department. Please try again.");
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
        <a href="/dashboard/admin" className="text-sm font-medium text-teal">
          ← Back to Administration
        </a>
        <button type="button" onClick={logout} className="btn-secondary">
          <LogOut size={16} /> {t("signOut")}
        </button>
      </div>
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
        <Card>
          <CardHeader><CardTitle>New Public Authority</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={createAuthority} className="space-y-4">
              <label className="label">
                Authority name
                <Input className="mt-1" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} required minLength={2} />
              </label>
              <label className="label">
                Address
                <Input className="mt-1" value={authForm.address} onChange={(e) => setAuthForm({ ...authForm, address: e.target.value })} />
              </label>
              <label className="label">
                Subject tags (comma-separated)
                <Input className="mt-1" value={authForm.subjectTags} onChange={(e) => setAuthForm({ ...authForm, subjectTags: e.target.value })} placeholder="taxation, customs, gst" />
              </label>
              <Button type="submit">Create authority</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>New Department</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={createDepartment} className="space-y-4">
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
                <Input className="mt-1" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} required minLength={2} />
              </label>
              <label className="label">
                Description
                <Input className="mt-1" value={deptForm.description} onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })} />
              </label>
              <Button type="submit">Create department</Button>
            </form>
          </CardContent>
        </Card>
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
        <Badge variant={auth.active ? "default" : "secondary"}>
          {auth.active ? "Active" : "Inactive"}
        </Badge>
      </td>
      <td className="flex gap-2 p-4">
        <Button
          size="sm"
          onClick={() =>
            onSave(auth._id, {
              name,
              address,
              subjectTags: tags.split(",").map((t) => t.trim()).filter(Boolean),
            })
          }
        >
          Save
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onSave(auth._id, { active: !auth.active })}
        >
          {auth.active ? "Deactivate" : "Reactivate"}
        </Button>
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
        <Badge variant={dept.active ? "default" : "secondary"}>
          {dept.active ? "Active" : "Inactive"}
        </Badge>
      </td>
      <td className="flex gap-2 p-4">
        <Button size="sm" onClick={() => onSave(dept._id, { name, description })}>
          Save
        </Button>
        <Button size="sm" variant="secondary" onClick={() => onSave(dept._id, { active: !dept.active })}>
          {dept.active ? "Deactivate" : "Reactivate"}
        </Button>
      </td>
    </tr>
  );
}
