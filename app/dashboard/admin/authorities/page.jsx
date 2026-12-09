"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/language-switcher";
import { AuthoritiesSkeleton } from "@/components/loading-states";
import { InlineErrorBanner } from "@/components/error-states";
import { translateApiMessage } from "@/lib/i18n";

export default function AuthoritiesAdminPage() {
  const { lang } = useLang();
  const isHi = lang === "hi";
  const [authorities, setAuthorities] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [authForm, setAuthForm] = useState({ name: "", address: "", subjectTags: "" });
  const [deptForm, setDeptForm] = useState({ authority: "", name: "", description: "" });
  const [editAuth, setEditAuth] = useState({ name: "", address: "", subjectTags: "" });

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [aRes, dRes] = await Promise.all([
        fetch("/api/admin/authorities", { cache: "no-store" }),
        fetch("/api/admin/departments", { cache: "no-store" }),
      ]);
      if (!aRes.ok || !dRes.ok) {
        setError(translateApiMessage("Could not load authorities and departments.", lang));
        return;
      }
      const nextAuths = (await aRes.json()).authorities || [];
      const nextDepts = (await dRes.json()).departments || [];
      setAuthorities(nextAuths);
      setDepartments(nextDepts);
      if (nextAuths.length && !selectedId) {
        setSelectedId(nextAuths[0]._id);
      }
    } catch {
      setError(translateApiMessage("Could not load authorities and departments.", lang));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const selectedAuth = useMemo(
    () => authorities.find((a) => a._id === selectedId) || authorities[0] || null,
    [authorities, selectedId]
  );

  useEffect(() => {
    if (!selectedAuth) return;
    setEditAuth({
      name: selectedAuth.name || "",
      address: selectedAuth.address || "",
      subjectTags: (selectedAuth.subjectTags || []).join(", "),
    });
    setDeptForm((prev) => ({ ...prev, authority: selectedAuth._id }));
  }, [selectedAuth?._id, selectedAuth?.name, selectedAuth?.address]);

  const filteredAuthorities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return authorities;
    return authorities.filter((a) =>
      `${a.name || ""} ${a.address || ""} ${(a.subjectTags || []).join(" ")}`.toLowerCase().includes(q)
    );
  }, [authorities, search]);

  const selectedDepartments = useMemo(() => {
    if (!selectedAuth) return [];
    return departments.filter((d) => String(d.authority?._id || d.authority) === String(selectedAuth._id));
  }, [departments, selectedAuth]);

  async function createAuthority(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const tags = authForm.subjectTags.split(",").map((t) => t.trim()).filter(Boolean);
    try {
      const r = await fetch("/api/admin/authorities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: authForm.name, address: authForm.address, subjectTags: tags }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setError(d.error ? translateApiMessage(d.error, lang) : (isHi ? "प्राधिकरण नहीं बन सका।" : "Could not create authority."));
      setAuthForm({ name: "", address: "", subjectTags: "" });
      setShowCreate(false);
      setSelectedId(d.authority._id);
      setNotice(isHi ? `प्राधिकरण "${d.authority.name}" बनाया गया।` : `Authority "${d.authority.name}" created.`);
      void load();
    } catch {
      setError(isHi ? "प्राधिकरण नहीं बन सका। कृपया पुनः प्रयास करें।" : "Could not create authority. Please try again.");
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
      if (!r.ok) return setError(d.error ? translateApiMessage(d.error, lang) : (isHi ? "प्राधिकरण अपडेट नहीं हो सका।" : "Could not update authority."));
      setNotice(isHi ? `प्राधिकरण "${d.authority.name}" अपडेट किया गया।` : `Authority "${d.authority.name}" updated.`);
      void load();
    } catch {
      setError(isHi ? "प्राधिकरण अपडेट नहीं हो सका। कृपया पुनः प्रयास करें।" : "Could not update authority. Please try again.");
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
      if (!r.ok) return setError(d.error ? translateApiMessage(d.error, lang) : (isHi ? "विभाग नहीं बन सका।" : "Could not create department."));
      setDeptForm({ authority: selectedAuth?._id || "", name: "", description: "" });
      setNotice(isHi ? `विभाग "${d.department.name}" बनाया गया।` : `Department "${d.department.name}" created.`);
      void load();
    } catch {
      setError(isHi ? "विभाग नहीं बन सका। कृपया पुनः प्रयास करें।" : "Could not create department. Please try again.");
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
      if (!r.ok) return setError(d.error ? translateApiMessage(d.error, lang) : (isHi ? "विभाग अपडेट नहीं हो सका।" : "Could not update department."));
      setNotice(isHi ? `विभाग "${d.department.name}" अपडेट किया गया।` : `Department "${d.department.name}" updated.`);
      void load();
    } catch {
      setError(isHi ? "विभाग अपडेट नहीं हो सका। कृपया पुनः प्रयास करें।" : "Could not update department. Please try again.");
    }
  }

  return (
    <div className="flex flex-col gap-section max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <Link
            href="/dashboard/admin"
            className="inline-flex items-center gap-1 self-start font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface min-h-[44px]"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_back</span>
            <span>{isHi ? "प्रशासन अवलोकन पर लौटें" : "Back to Admin overview"}</span>
          </Link>
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isHi ? "धारा 4(1)(ख) · सार्वजनिक प्राधिकरण" : "Section 4(1)(b) · Public authorities"}
          </span>
          <h1 className="font-display text-display-md-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isHi ? "प्राधिकरण व विभाग" : "Authorities & departments"}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-lg bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90"
        >
          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">{showCreate ? "close" : "add"}</span>
          <span>{showCreate ? (isHi ? "फ़ॉर्म बंद करें" : "Close form") : (isHi ? "नया प्राधिकरण" : "New authority")}</span>
        </button>
      </header>

      <InlineErrorBanner message={error} onRetry={load} />
      {notice && (
        <p role="status" className="px-gutter-md py-gutter-sm bg-acid-lime text-on-acid-lime border border-light-outline-variant rounded-sm font-label text-label-md">
          {notice}
        </p>
      )}

      {showCreate && (
        <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg md:p-gutter-xl">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-gutter-md">
            {isHi ? "नया सार्वजनिक प्राधिकरण बनाएं" : "Create new public authority"}
          </h2>
          <form onSubmit={createAuthority} className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-end">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">{isHi ? "प्राधिकरण का नाम" : "Authority name"}</span>
              <input
                type="text"
                required
                minLength={2}
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                placeholder={isHi ? "लोक निर्माण विभाग" : "Public Works Department"}
                className="min-h-[44px] px-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">{isHi ? "पता" : "Address"}</span>
              <input
                type="text"
                value={authForm.address}
                onChange={(e) => setAuthForm({ ...authForm, address: e.target.value })}
                placeholder={isHi ? "वार्ड 14 सिविक सेंटर" : "Ward 14 Civic Centre"}
                className="min-h-[44px] px-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">{isHi ? "विषय टैग (कॉमा से अलग)" : "Subject tags (comma-separated)"}</span>
              <input
                type="text"
                value={authForm.subjectTags}
                onChange={(e) => setAuthForm({ ...authForm, subjectTags: e.target.value })}
                placeholder={isHi ? "सड़क, निविदा, बिल" : "roads, tenders, bills"}
                className="min-h-[44px] px-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
              />
            </label>
            <div className="md:col-span-3 flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] px-gutter-xl bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90"
              >
                {isHi ? "प्राधिकरण बनाएं" : "Create authority"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Master-Detail Layout */}
      {loading && authorities.length === 0 ? (
        <AuthoritiesSkeleton embedded />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left 5 Cols: Searchable Authority Tree */}
        <section
          className="lg:col-span-5 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md"
          aria-label="Authority tree"
        >
          <div className="relative flex items-center">
            <span className="material-symbols-outlined absolute left-3 text-light-on-surface-variant pointer-events-none" aria-hidden="true">search</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isHi ? "प्राधिकरण फ़िल्टर करें..." : "Filter authorities..."}
              aria-label={isHi ? "प्राधिकरण फ़िल्टर करें" : "Filter authorities"}
              className="min-h-[44px] w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface dark:bg-dark-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
            />
          </div>

          {filteredAuthorities.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md">
              {isHi ? "कोई प्राधिकरण नहीं मिला।" : "No authorities found."}
            </p>
          ) : (
            <ul className="flex flex-col gap-gutter-xs">
              {filteredAuthorities.map((auth) => {
                const isSelected = selectedAuth?._id === auth._id;
                const deptCount = departments.filter(
                  (d) => String(d.authority?._id || d.authority) === String(auth._id)
                ).length;
                return (
                  <li key={auth._id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(auth._id)}
                      className={`w-full text-left p-gutter-md rounded-sm flex items-center justify-between gap-gutter-sm transition-colors duration-state-change ${
                        isSelected
                          ? "bg-cobalt-tint dark:bg-dark-surface-container-high text-on-cobalt-tint dark:text-dark-on-surface border-l-4 border-electric-cobalt"
                          : "hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-headline text-headline-sm truncate">{auth.name}</p>
                        <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {deptCount} {isHi ? "विभाग" : deptCount === 1 ? "department" : "departments"}
                        </p>
                      </div>
                      <span
                        className={`px-gutter-sm py-0.5 font-label text-label-sm rounded-sm shrink-0 ${
                          auth.active
                            ? "bg-acid-lime text-on-acid-lime"
                            : "bg-coral text-on-coral"
                        }`}
                      >
                        {auth.active ? (isHi ? "सक्रिय" : "Active") : (isHi ? "निष्क्रिय" : "Inactive")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right 7 Cols: Master-Detail Editor + Departments */}
        <section
          className="lg:col-span-7 flex flex-col gap-gutter-lg"
          aria-label="Edit authority"
        >
          {selectedAuth ? (
            <>
              <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
                <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                  <div>
                    <span className="font-mono text-label-sm text-electric-cobalt dark:text-dark-primary">
                      {isHi ? "सार्वजनिक प्राधिकरण" : "Public Authority"}
                    </span>
                    <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                      {selectedAuth.name}
                    </h2>
                  </div>
                  <span
                    className={`px-gutter-sm py-1 font-label text-label-sm rounded-sm ${
                      selectedAuth.active ? "bg-acid-lime text-on-acid-lime" : "bg-coral text-on-coral"
                    }`}
                  >
                    {selectedAuth.active ? (isHi ? "सक्रिय · आरटीआई स्वीकार्य" : "Active · Accepting RTIs") : (isHi ? "निष्क्रिय" : "Inactive")}
                  </span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void updateAuthority(selectedAuth._id, {
                      name: editAuth.name,
                      address: editAuth.address,
                      subjectTags: editAuth.subjectTags.split(",").map((t) => t.trim()).filter(Boolean),
                    });
                  }}
                  className="flex flex-col gap-gutter-md"
                >
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md">{isHi ? "आधिकारिक प्राधिकरण नाम" : "Official authority name"}</span>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={editAuth.name}
                      onChange={(e) => setEditAuth({ ...editAuth, name: e.target.value })}
                      className="min-h-[44px] px-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md">{isHi ? "पता" : "Address"}</span>
                    <input
                      type="text"
                      value={editAuth.address}
                      onChange={(e) => setEditAuth({ ...editAuth, address: e.target.value })}
                      className="min-h-[44px] px-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md">{isHi ? "विषय टैग" : "Subject tags"}</span>
                    <input
                      type="text"
                      value={editAuth.subjectTags}
                      onChange={(e) => setEditAuth({ ...editAuth, subjectTags: e.target.value })}
                      className="min-h-[44px] px-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-end gap-gutter-md pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <button
                      type="button"
                      onClick={() => void updateAuthority(selectedAuth._id, { active: !selectedAuth.active })}
                      className="min-h-[44px] px-gutter-lg border-2 border-light-outline dark:border-dark-outline font-label text-label-lg rounded-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                    >
                      {selectedAuth.active ? (isHi ? "निष्क्रिय करें" : "Deactivate") : (isHi ? "पुनः सक्रिय करें" : "Reactivate")}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[44px] px-gutter-xl bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm hover:opacity-90"
                    >
                      {isHi ? "परिवर्तन सहेजें" : "Save changes"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Departments for Selected Authority */}
              <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
                <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {isHi ? "विभाग" : "Departments"} ({selectedDepartments.length})
                </h3>

                {selectedDepartments.length > 0 && (
                  <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {selectedDepartments.map((dept) => (
                      <DepartmentRow key={dept._id} dept={dept} onSave={updateDepartment} />
                    ))}
                  </div>
                )}

                <form onSubmit={createDepartment} className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm items-end">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">{isHi ? "नया विभाग नाम" : "New department name"}</span>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={deptForm.name}
                      onChange={(e) => setDeptForm({ ...deptForm, authority: selectedAuth._id, name: e.target.value })}
                      placeholder={isHi ? "वार्ड 14 अभियांत्रिकी" : "Ward 14 Engineering"}
                      className="min-h-[44px] px-gutter-sm bg-light-surface dark:bg-dark-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">{isHi ? "विवरण" : "Description"}</span>
                    <input
                      type="text"
                      value={deptForm.description}
                      onChange={(e) => setDeptForm({ ...deptForm, authority: selectedAuth._id, description: e.target.value })}
                      placeholder={isHi ? "सड़क और जल निकासी" : "Roads and drainage"}
                      className="min-h-[44px] px-gutter-sm bg-light-surface dark:bg-dark-surface border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md focus:border-electric-cobalt focus:ring-0 focus:outline-none"
                    />
                  </label>
                  <button
                    type="submit"
                    className="min-h-[44px] px-gutter-md bg-electric-cobalt text-on-electric-cobalt font-label text-label-md rounded-sm hover:opacity-90"
                  >
                    {isHi ? "विभाग जोड़ें" : "Add department"}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-xl">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isHi ? "विभाग प्रबंधित करने के लिए एक प्राधिकरण चुनें या नया बनाएं।" : "Select an authority or create a new one to manage departments."}
              </p>
            </div>
          )}
        </section>
      </div>
      )}
    </div>
  );
}

function DepartmentRow({ dept, onSave }) {
  const { lang } = useLang();
  const isHi = lang === "hi";
  const [name, setName] = useState(dept.name);
  const [description, setDescription] = useState(dept.description || "");

  return (
    <div className="py-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm flex-1">
        <input
          type="text"
          aria-label="Department name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-[44px] px-gutter-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md"
        />
        <input
          type="text"
          aria-label="Department description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={isHi ? "विवरण" : "Description"}
          className="min-h-[44px] px-gutter-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-body text-body-md"
        />
      </div>
      <div className="flex items-center gap-gutter-xs shrink-0">
        <span
          className={`px-gutter-sm py-0.5 font-label text-label-sm rounded-sm ${
            dept.active ? "bg-acid-lime text-on-acid-lime" : "bg-coral text-on-coral"
          }`}
        >
          {dept.active ? (isHi ? "सक्रिय" : "Active") : (isHi ? "निष्क्रिय" : "Inactive")}
        </span>
        <button
          type="button"
          onClick={() => void onSave(dept._id, { name, description })}
          className="min-h-[44px] px-gutter-md border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md hover:border-light-outline"
        >
          {isHi ? "सहेजें" : "Save"}
        </button>
        <button
          type="button"
          onClick={() => void onSave(dept._id, { active: !dept.active })}
          className="min-h-[44px] px-gutter-md border border-light-outline-variant dark:border-dark-outline-variant rounded-sm font-label text-label-md hover:border-light-outline"
        >
          {dept.active ? (isHi ? "निष्क्रिय करें" : "Deactivate") : (isHi ? "पुनः सक्रिय करें" : "Reactivate")}
        </button>
      </div>
    </div>
  );
}
