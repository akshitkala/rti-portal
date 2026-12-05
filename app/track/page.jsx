"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import { useLang } from "@/components/language-switcher";
import { formatDateLocale, statusLabel } from "@/lib/i18n";

export default function TrackRTI(){
  const { lang, t } = useLang();
  const [reference,setReference]=useState("");
  const [result,setResult]=useState(null);
  const [error,setError]=useState("");
  async function submit(e){
    e.preventDefault();setError("");setResult(null);
    try{
      const r=await fetch(`/api/applications/track/${encodeURIComponent(reference.trim())}`,{cache:"no-store"});
      const data=await r.json().catch(()=>({}));
      if(!r.ok)return setError(r.status===401?t("trackSignIn"):r.status===403?t("trackForbidden"):t("trackNotFound"));
      setResult(data.application);
    }catch{
      setError(t("trackNotFound"));
    }
  }
  return <main className="mx-auto max-w-2xl px-5 py-16">
    <div className="card p-7 sm:p-9">
      <p className="text-xs font-bold tracking-widest text-emerald-700">{t("trackingEyebrow")}</p>
      <h1 className="mt-2 text-3xl font-bold text-navy">{t("trackingTitle")}</h1>
      <form onSubmit={submit} className="mt-6 flex gap-3">
        <input className="field mt-0 flex-1 font-mono" name="reference" value={reference} onChange={e=>setReference(e.target.value.toUpperCase())} placeholder="RTI-2026-123456" required/>
        <button className="btn-primary"><Search size={16}/>{t("trackBtn")}</button>
      </form>
      {error&&<p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {result&&<dl className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-5 text-sm sm:grid-cols-2">
        <Info label={t("referenceLabel")} value={result.referenceNumber}/>
        <Info label={t("subject")} value={result.subject}/>
        <Info label={t("departmentLabel")} value={result.department}/>
        <Info label={t("statusLabelText")} value={statusLabel(result.status,lang)}/>
        <Info label={t("submittedAtLabel")} value={formatDateLocale(result.submittedAt,lang,true)}/>
        <Info label={t("lastUpdatedLabel")} value={formatDateLocale(result.updatedAt,lang,true)}/>
      </dl>}
      {result?.officialResponse&&<article className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-5"><h2 className="font-bold text-emerald-900">{t("officialResponse")}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{result.officialResponse.body}</p></article>}
    </div>
  </main>
}
function Info({label,value}){return <div><dt className="text-slate-500">{label}</dt><dd className="mt-1 font-semibold text-navy">{value}</dd></div>}
